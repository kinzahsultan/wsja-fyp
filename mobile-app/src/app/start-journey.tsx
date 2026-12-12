import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '../firebase';

type RouteOption = {
  id: string;
  title: string;
  description: string;
  distance: string;
  eta: string;
  safetyNote: string;
};

type TrustedContact = {
  id: string;
  name: string;
  phone: string;
  relation?: string;
};

type GpsCoords = {
  latitude: number;
  longitude: number;
};

const EMERGENCY_TYPES = [
  'Harassment / Threat',
  'Unsafe / Isolated Area',
  'Medical / Accident',
  'Vehicle / Route Issue',
];

export default function StartJourney() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [startLocation, setStartLocation] = useState('');
  const [destination, setDestination] = useState('');
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [activeJourneyId, setActiveJourneyId] = useState<string | null>(null);
  const [trustedContacts, setTrustedContacts] = useState<TrustedContact[]>([]);
  const [currentCoords, setCurrentCoords] = useState<GpsCoords | null>(null);
  const [emergencyType, setEmergencyType] = useState<string>(EMERGENCY_TYPES[0]);
  const [lastCheckInTime, setLastCheckInTime] = useState<string | null>(null);
  const [fetchingLocation, setFetchingLocation] = useState(false);
  const [starting, setStarting] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [sendingSos, setSendingSos] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        try {
          const q = query(
            collection(db, 'trustedContacts'),
            where('userId', '==', currentUser.uid)
          );
          const snap = await getDocs(q);
          const list: TrustedContact[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: data.name || data.contactName || 'Trusted Contact',
              phone: data.phone || data.phoneNumber || '',
              relation: data.relationship || data.relation || '',
            };
          });
          setTrustedContacts(list);
        } catch {
          // Agar trusted contacts load na hon to journey flow phir bhi chalega
        }
      } else {
        setTrustedContacts([]);
      }
    });

    return unsubscribe;
  }, []);

  const fetchLiveCoordinates = async (): Promise<GpsCoords | null> => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Denied',
          'Location permission is required to capture your GPS coordinates.'
        );
        return null;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const coords: GpsCoords = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      setCurrentCoords(coords);
      return coords;
    } catch {
      return null;
    }
  };

  const handleUseCurrentLocation = async () => {
    setFetchingLocation(true);
    try {
      const coords = await fetchLiveCoordinates();
      if (!coords) {
        Alert.alert('Location Error', 'Could not fetch current GPS location.');
        return;
      }

      let readableAddress = `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`;
      try {
        const places = await Location.reverseGeocodeAsync(coords);
        if (places.length > 0) {
          const place = places[0];
          const parts = [place.name, place.street, place.city, place.region].filter(
            Boolean
          );
          if (parts.length > 0) {
            readableAddress = parts.join(', ');
          }
        }
      } catch {
        // Agar reverse geocode fail ho to coordinates hi use hon ge
      }

      setStartLocation(readableAddress);
    } finally {
      setFetchingLocation(false);
    }
  };

  const handleFindRoutes = () => {
    if (!startLocation.trim() || !destination.trim()) {
      Alert.alert('Error', 'Please enter both Start Location and Destination');
      return;
    }

    const origin = startLocation.trim();
    const dest = destination.trim();

    const generatedRoutes: RouteOption[] = [
      {
        id: 'route-1',
        title: 'Route 1: Main Road & Well-Lit Path',
        description: `${origin}  →  Main Highway  →  ${dest}`,
        distance: '4.8 km',
        eta: '12 mins',
        safetyNote: 'Recommended • Active street lights & frequent traffic',
      },
      {
        id: 'route-2',
        title: 'Route 2: Shortest Inner Route',
        description: `${origin}  →  Inner Link Road  →  ${dest}`,
        distance: '3.6 km',
        eta: '9 mins',
        safetyNote: 'Fastest • Moderate traffic',
      },
      {
        id: 'route-3',
        title: 'Route 3: Alternative Bypass Route',
        description: `${origin}  →  Ring / Service Lane  →  ${dest}`,
        distance: '5.5 km',
        eta: '15 mins',
        safetyNote: 'Backup option • Avoid late at night',
      },
    ];

    setRoutes(generatedRoutes);
    setSelectedRouteId(generatedRoutes[0].id);
    setActiveJourneyId(null);
    setLastCheckInTime(null);
  };

  const selectedRoute =
    routes.find((item) => item.id === selectedRouteId) || null;

  const handleStartJourney = async () => {
    if (!startLocation.trim() || !destination.trim()) {
      Alert.alert('Error', 'Please enter Start Location and Destination');
      return;
    }

    if (!selectedRoute) {
      Alert.alert('Error', 'Please find and select a route first');
      return;
    }

    const currentAuthUser = auth.currentUser || user;
    if (!currentAuthUser) {
      Alert.alert('Error', 'Please login again to start a journey');
      return;
    }

    setStarting(true);

    try {
      const latestCoords = currentCoords || (await fetchLiveCoordinates());

      const docRef = await addDoc(collection(db, 'journeys'), {
        userId: currentAuthUser.uid,
        userEmail: (currentAuthUser.email || '').toLowerCase(),
        startLocation: startLocation.trim(),
        destination: destination.trim(),
        startCoordinates: latestCoords || null,
        mapsLink: latestCoords
          ? `https://www.google.com/maps?q=${latestCoords.latitude},${latestCoords.longitude}`
          : null,
        selectedRoute: {
          id: selectedRoute.id,
          title: selectedRoute.title,
          description: selectedRoute.description,
          distance: selectedRoute.distance,
          eta: selectedRoute.eta,
        },
        trustedContactsCount: trustedContacts.length,
        trustedContacts: trustedContacts.map((c) => ({
          name: c.name,
          phone: c.phone,
          relation: c.relation || '',
        })),
        monitoringStatus: 'Active Monitoring',
        status: 'Active',
        startedAt: serverTimestamp(),
      });

      setActiveJourneyId(docRef.id);
      setLastCheckInTime(null);
      Alert.alert(
        'Journey Started',
        `Your journey to ${destination.trim()} is now active with smart monitoring.`
      );
    } catch {
      Alert.alert('Error', 'Could not start journey. Check Firestore rules.');
    } finally {
      setStarting(false);
    }
  };

  const handleSafeCheckIn = async () => {
    if (!activeJourneyId) return;

    setCheckingIn(true);
    try {
      const liveCoords = (await fetchLiveCoordinates()) || currentCoords;
      const nowLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      await updateDoc(doc(db, 'journeys', activeJourneyId), {
        monitoringStatus: 'Checked In Safe',
        lastCheckInAt: serverTimestamp(),
        lastCheckInCoords: liveCoords || null,
      });

      setLastCheckInTime(nowLabel);
      Alert.alert(
        'Safe Check-In Confirmed',
        `Status updated as Safe at ${nowLabel}.`
      );
    } catch {
      Alert.alert('Error', 'Could not update safe check-in.');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleSendSosAlert = async () => {
    const currentAuthUser = auth.currentUser || user;
    if (!currentAuthUser) {
      Alert.alert('Error', 'Please login again to send an SOS alert');
      return;
    }

    setSendingSos(true);
    try {
      const liveCoords = (await fetchLiveCoordinates()) || currentCoords;

      await addDoc(collection(db, 'sosAlerts'), {
        userId: currentAuthUser.uid,
        userEmail: (currentAuthUser.email || '').toLowerCase(),
        journeyId: activeJourneyId || null,
        emergencyType,
        startLocation: startLocation.trim() || 'Not specified',
        destination: destination.trim() || 'Not specified',
        liveCoordinates: liveCoords || null,
        mapsLink: liveCoords
          ? `https://www.google.com/maps?q=${liveCoords.latitude},${liveCoords.longitude}`
          : null,
        selectedRoute: selectedRoute
          ? {
              id: selectedRoute.id,
              title: selectedRoute.title,
              description: selectedRoute.description,
            }
          : null,
        notifiedContacts: trustedContacts.map((c) => ({
          name: c.name,
          phone: c.phone,
        })),
        status: 'Triggered',
        createdAt: serverTimestamp(),
      });

      const gpsText = liveCoords
        ? `\nGPS: ${liveCoords.latitude.toFixed(5)}, ${liveCoords.longitude.toFixed(5)}`
        : '';
      const contactSummary =
        trustedContacts.length > 0
          ? `Type: ${emergencyType}\nAlert logged for ${trustedContacts.length} trusted contact(s).${gpsText}`
          : `Type: ${emergencyType}\nAlert logged in Firestore.${gpsText}`;

      Alert.alert('SOS Alert Sent', contactSummary);
    } catch {
      Alert.alert('Error', 'Could not send SOS alert. Check Firestore rules.');
    } finally {
      setSendingSos(false);
    }
  };

  const handleCompleteJourney = async () => {
    if (!activeJourneyId) return;

    setCompleting(true);
    try {
      await updateDoc(doc(db, 'journeys', activeJourneyId), {
        monitoringStatus: 'Arrived Safely',
        status: 'Completed',
        completedAt: serverTimestamp(),
      });
      setActiveJourneyId(null);
      setLastCheckInTime(null);
      Alert.alert('Journey Completed', 'You have reached your destination safely!');
    } catch {
      Alert.alert('Error', 'Could not update journey status.');
    } finally {
      setCompleting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Start Journey</Text>
      <Text style={styles.subtitle}>
        Enter start & destination, pick a route, and begin safely
      </Text>

      <Text style={styles.label}>Start Location</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g., UOG Campus / Home"
        value={startLocation}
        onChangeText={setStartLocation}
      />

      <TouchableOpacity
        style={styles.gpsButton}
        onPress={handleUseCurrentLocation}
        disabled={fetchingLocation}
      >
        {fetchingLocation ? (
          <ActivityIndicator color="#6a1b9a" />
        ) : (
          <Text style={styles.gpsButtonText}>Use Current GPS Location</Text>
        )}
      </TouchableOpacity>

      {currentCoords && (
        <Text style={styles.coordsText}>
          GPS Captured: {currentCoords.latitude.toFixed(5)},{' '}
          {currentCoords.longitude.toFixed(5)}
        </Text>
      )}

      <Text style={styles.label}>Destination</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g., Gujrat City / Market"
        value={destination}
        onChangeText={setDestination}
      />

      <TouchableOpacity style={styles.findButton} onPress={handleFindRoutes}>
        <Text style={styles.findButtonText}>Find Possible Routes</Text>
      </TouchableOpacity>

      {routes.length > 0 && (
        <View style={styles.routesSection}>
          <Text style={styles.sectionTitle}>Select a Route</Text>

          {routes.map((route) => {
            const isSelected = route.id === selectedRouteId;
            return (
              <TouchableOpacity
                key={route.id}
                style={[
                  styles.routeCard,
                  isSelected && styles.routeCardSelected,
                ]}
                onPress={() => setSelectedRouteId(route.id)}
              >
                <Text style={styles.routeTitle}>
                  {isSelected ? '✓ ' : ''}
                  {route.title}
                </Text>
                <Text style={styles.routeDesc}>{route.description}</Text>
                <Text style={styles.routeMeta}>
                  {route.distance} • {route.eta}
                </Text>
                <Text style={styles.routeSafety}>{route.safetyNote}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {selectedRoute && !activeJourneyId && (
        <TouchableOpacity
          style={styles.startButton}
          onPress={handleStartJourney}
          disabled={starting}
        >
          {starting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.startButtonText}>Start Journey</Text>
          )}
        </TouchableOpacity>
      )}

      {activeJourneyId && (
        <View style={styles.activeBanner}>
          <Text style={styles.activeTitle}>Journey Status: Active</Text>
          <Text style={styles.activeText}>
            {startLocation.trim()} → {destination.trim()}
          </Text>
          <Text style={styles.contactsInfo}>
            Trusted Contacts Linked: {trustedContacts.length}
          </Text>

          {lastCheckInTime && (
            <Text style={styles.checkInBadge}>
              Last Safe Check-In: {lastCheckInTime}
            </Text>
          )}

          <TouchableOpacity
            style={styles.checkInButton}
            onPress={handleSafeCheckIn}
            disabled={checkingIn}
          >
            {checkingIn ? (
              <ActivityIndicator color="#6a1b9a" />
            ) : (
              <Text style={styles.checkInButtonText}>
                Smart Check-In: I Am Safe
              </Text>
            )}
          </TouchableOpacity>

          <Text style={styles.emergencyLabel}>Select Emergency Type (for SOS):</Text>
          <View style={styles.typeWrap}>
            {EMERGENCY_TYPES.map((type) => {
              const selected = emergencyType === type;
              return (
                <TouchableOpacity
                  key={type}
                  style={[styles.typeChip, selected && styles.typeChipSelected]}
                  onPress={() => setEmergencyType(type)}
                >
                  <Text
                    style={[
                      styles.typeChipText,
                      selected && styles.typeChipTextSelected,
                    ]}
                  >
                    {type}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={styles.sosButton}
            onPress={handleSendSosAlert}
            disabled={sendingSos}
          >
            {sendingSos ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.startButtonText}>Send SOS Alert</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.completeButton}
            onPress={handleCompleteJourney}
            disabled={completing}
          >
            {completing ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.startButtonText}>Mark Journey Completed</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.replace('/home')}
      >
        <Text style={styles.backButtonText}>Back to Home</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 24,
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#6a1b9a',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 6,
  },
  subtitle: {
    textAlign: 'center',
    color: '#666666',
    marginBottom: 20,
    fontSize: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 8,
    padding: 13,
    marginBottom: 10,
    fontSize: 16,
  },
  gpsButton: {
    borderWidth: 1,
    borderColor: '#6a1b9a',
    backgroundColor: '#f3e5f5',
    padding: 11,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  gpsButtonText: {
    color: '#6a1b9a',
    fontSize: 14,
    fontWeight: 'bold',
  },
  coordsText: {
    fontSize: 12,
    color: '#2e7d32',
    fontWeight: '600',
    marginBottom: 12,
  },
  findButton: {
    backgroundColor: '#4a148c',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 18,
  },
  findButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  routesSection: {
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 10,
  },
  routeCard: {
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
    backgroundColor: '#fafafa',
  },
  routeCardSelected: {
    borderColor: '#6a1b9a',
    borderWidth: 2,
    backgroundColor: '#f3e5f5',
  },
  routeTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#6a1b9a',
    marginBottom: 4,
  },
  routeDesc: {
    fontSize: 14,
    color: '#333333',
    marginBottom: 4,
  },
  routeMeta: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111111',
    marginBottom: 4,
  },
  routeSafety: {
    fontSize: 12,
    color: '#555555',
  },
  startButton: {
    backgroundColor: '#6a1b9a',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  startButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  activeBanner: {
    borderWidth: 1,
    borderColor: '#6a1b9a',
    backgroundColor: '#f3e5f5',
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
  },
  activeTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#6a1b9a',
    marginBottom: 4,
  },
  activeText: {
    fontSize: 14,
    color: '#222222',
    marginBottom: 6,
  },
  contactsInfo: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4a148c',
    marginBottom: 8,
  },
  checkInBadge: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#2e7d32',
    marginBottom: 8,
  },
  checkInButton: {
    borderWidth: 1.5,
    borderColor: '#6a1b9a',
    backgroundColor: '#ffffff',
    padding: 11,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  checkInButtonText: {
    color: '#6a1b9a',
    fontSize: 14,
    fontWeight: 'bold',
  },
  emergencyLabel: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 6,
  },
  typeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  typeChip: {
    borderWidth: 1,
    borderColor: '#999999',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  typeChipSelected: {
    borderColor: '#c62828',
    backgroundColor: '#c62828',
  },
  typeChipText: {
    fontSize: 12,
    color: '#333333',
    fontWeight: '600',
  },
  typeChipTextSelected: {
    color: '#ffffff',
  },
  sosButton: {
    backgroundColor: '#c62828',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  completeButton: {
    backgroundColor: '#2e7d32',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
  },
  backButton: {
    borderWidth: 1,
    borderColor: '#6a1b9a',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  backButtonText: {
    color: '#6a1b9a',
    fontSize: 15,
    fontWeight: 'bold',
  },
});