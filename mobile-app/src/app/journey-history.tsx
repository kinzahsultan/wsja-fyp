import { useRouter } from 'expo-router';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { auth, db } from '../firebase';

type JourneyRecord = {
  id: string;
  startLocation: string;
  destination: string;
  routeTitle: string;
  distance: string;
  eta: string;
  status: string;
  coordsLabel: string;
};

type SosRecord = {
  id: string;
  startLocation: string;
  destination: string;
  status: string;
  contactsCount: number;
  coordsLabel: string;
};

export default function JourneyHistory() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [journeys, setJourneys] = useState<JourneyRecord[]>([]);
  const [alerts, setAlerts] = useState<SosRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const formatCoords = (raw: any): string => {
    if (
      raw &&
      typeof raw.latitude === 'number' &&
      typeof raw.longitude === 'number'
    ) {
      return `${raw.latitude.toFixed(5)}, ${raw.longitude.toFixed(5)}`;
    }
    return '';
  };

  const loadHistory = async (targetUser: User | null) => {
    if (!targetUser) {
      setJourneys([]);
      setAlerts([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const journeyQuery = query(
        collection(db, 'journeys'),
        where('userId', '==', targetUser.uid)
      );
      const journeySnap = await getDocs(journeyQuery);
      const journeyList: JourneyRecord[] = journeySnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          startLocation: data.startLocation || 'Unknown Start',
          destination: data.destination || 'Unknown Destination',
          routeTitle: data.selectedRoute?.title || 'Selected Route',
          distance: data.selectedRoute?.distance || '',
          eta: data.selectedRoute?.eta || '',
          status: data.status || 'Active',
          coordsLabel: formatCoords(data.startCoordinates),
        };
      });

      const alertQuery = query(
        collection(db, 'sosAlerts'),
        where('userId', '==', targetUser.uid)
      );
      const alertSnap = await getDocs(alertQuery);
      const alertList: SosRecord[] = alertSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          startLocation: data.startLocation || 'Not specified',
          destination: data.destination || 'Not specified',
          status: data.status || 'Triggered',
          contactsCount: Array.isArray(data.notifiedContacts)
            ? data.notifiedContacts.length
            : 0,
          coordsLabel: formatCoords(data.liveCoordinates),
        };
      });

      setJourneys(journeyList);
      setAlerts(alertList);
    } catch {
      setJourneys([]);
      setAlerts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      loadHistory(currentUser);
    });
    return unsubscribe;
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadHistory(auth.currentUser || user);
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      <Text style={styles.title}>Journey & SOS History</Text>
      <Text style={styles.subtitle}>
        Review your past trips and triggered safety alerts
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color="#6a1b9a" style={styles.loader} />
      ) : (
        <>
          <Text style={styles.sectionTitle}>Journeys ({journeys.length})</Text>
          {journeys.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No journeys found yet.</Text>
            </View>
          ) : (
            journeys.map((item) => {
              const isCompleted = item.status === 'Completed';
              return (
                <View key={item.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>
                      {item.startLocation} → {item.destination}
                    </Text>
                    <Text
                      style={[
                        styles.badge,
                        isCompleted ? styles.badgeCompleted : styles.badgeActive,
                      ]}
                    >
                      {item.status}
                    </Text>
                  </View>
                  <Text style={styles.cardSub}>{item.routeTitle}</Text>
                  {(item.distance || item.eta) && (
                    <Text style={styles.cardMeta}>
                      {item.distance}
                      {item.distance && item.eta ? ' • ' : ''}
                      {item.eta}
                    </Text>
                  )}
                  {item.coordsLabel ? (
                    <Text style={styles.coordsMeta}>GPS: {item.coordsLabel}</Text>
                  ) : null}
                </View>
              );
            })
          )}

          <Text style={styles.sectionTitle}>SOS Alerts ({alerts.length})</Text>
          {alerts.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No SOS alerts triggered.</Text>
            </View>
          ) : (
            alerts.map((alertItem) => (
              <View key={alertItem.id} style={styles.sosCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sosTitle}>
                    {alertItem.startLocation} → {alertItem.destination}
                  </Text>
                  <Text style={styles.sosBadge}>{alertItem.status}</Text>
                </View>
                <Text style={styles.cardMeta}>
                  Trusted Contacts Linked: {alertItem.contactsCount}
                </Text>
                {alertItem.coordsLabel ? (
                  <Text style={styles.sosCoordsMeta}>
                    GPS: {alertItem.coordsLabel}
                  </Text>
                ) : null}
              </View>
            ))
          )}
        </>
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
  loader: {
    marginVertical: 24,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#222222',
    marginTop: 8,
    marginBottom: 10,
  },
  card: {
    borderWidth: 1,
    borderColor: '#dcdcdc',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    backgroundColor: '#fafafa',
  },
  sosCard: {
    borderWidth: 1,
    borderColor: '#ef9a9a',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    backgroundColor: '#fff5f5',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#222222',
    flex: 1,
  },
  sosTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#c62828',
    flex: 1,
  },
  badge: {
    fontSize: 12,
    fontWeight: 'bold',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  badgeCompleted: {
    backgroundColor: '#e8f5e9',
    color: '#2e7d32',
  },
  badgeActive: {
    backgroundColor: '#f3e5f5',
    color: '#6a1b9a',
  },
  sosBadge: {
    fontSize: 12,
    fontWeight: 'bold',
    backgroundColor: '#ffebee',
    color: '#c62828',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  cardSub: {
    fontSize: 14,
    color: '#4a148c',
    marginBottom: 4,
  },
  cardMeta: {
    fontSize: 13,
    color: '#555555',
  },
  coordsMeta: {
    fontSize: 12,
    color: '#2e7d32',
    fontWeight: '600',
    marginTop: 4,
  },
  sosCoordsMeta: {
    fontSize: 12,
    color: '#c62828',
    fontWeight: '600',
    marginTop: 4,
  },
  emptyCard: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    backgroundColor: '#fafafa',
  },
  emptyText: {
    color: '#666666',
    fontSize: 14,
    textAlign: 'center',
  },
  backButton: {
    borderWidth: 1,
    borderColor: '#6a1b9a',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  backButtonText: {
    color: '#6a1b9a',
    fontSize: 15,
    fontWeight: 'bold',
  },
});