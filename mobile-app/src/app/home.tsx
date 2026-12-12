import { useRouter } from 'expo-router';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
} from 'react-native';
import { auth, db } from '../firebase';

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [fullName, setFullName] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        setFullName(currentUser.displayName || 'User');
        try {
          const snap = await getDoc(doc(db, 'users', currentUser.uid));
          if (snap.exists()) {
            const data = snap.data();
            if (data?.fullName) {
              setFullName(data.fullName);
            }
          }
        } catch {
          // Agar Firestore read mein error aaye to displayName fallback rahega
        }
      } else {
        setFullName('');
      }
    });

    return unsubscribe;
  }, []);

  const handleLogout = async () => {
    try {
      setLoading(true);
      await signOut(auth);
      router.replace('/');
    } catch {
      Alert.alert('Error', 'Could not log out. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>
        Welcome, {fullName || user?.displayName || 'User'}!
      </Text>

      <Text style={styles.sub}>Women Smart Journey Assistant</Text>

      <Text style={styles.label}>Your Email</Text>
      <Text style={styles.email}>{user?.email || 'No email found'}</Text>

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={() => router.push('/start-journey')}
      >
        <Text style={styles.primaryButtonText}>Start Journey</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.profileButton}
        onPress={() => router.push('/journey-history')}
      >
        <Text style={styles.profileButtonText}>Journey History</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.profileButton}
        onPress={() => router.push('/profile')}
      >
        <Text style={styles.profileButtonText}>My Profile</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.profileButton}
        onPress={() => router.push('/trusted-contacts')}
      >
        <Text style={styles.profileButtonText}>Trusted Contacts</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.profileButton}
        onPress={() => router.push('/organizations')}
      >
        <Text style={styles.profileButtonText}>Verified Organizations</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.profileButton}
        onPress={() => router.push('/safety-guide')}
      >
        <Text style={styles.profileButtonText}>Safety & Reporting</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.button}
        onPress={handleLogout}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.buttonText}>Logout</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#6a1b9a',
    textAlign: 'center',
  },
  sub: {
    fontSize: 16,
    color: '#444444',
    textAlign: 'center',
    marginTop: 6,
  },
  label: {
    fontSize: 14,
    color: '#777777',
    textAlign: 'center',
    marginTop: 30,
  },
  email: {
    fontSize: 16,
    color: '#222222',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 28,
  },
  primaryButton: {
    backgroundColor: '#6a1b9a',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 14,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  profileButton: {
    borderWidth: 2,
    borderColor: '#6a1b9a',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 14,
  },
  profileButtonText: {
    color: '#6a1b9a',
    fontSize: 16,
    fontWeight: 'bold',
  },
  button: {
    backgroundColor: '#4a148c',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});