import { useRouter } from 'expo-router';
import { onAuthStateChanged, updateProfile, User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '../firebase';

export default function EditProfile() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [fullName, setFullName] = useState<string>('');
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [initialLoading, setInitialLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (!currentUser) {
        setInitialLoading(false);
        return;
      }

      setFullName(currentUser.displayName || '');
      setInitialLoading(true);

      try {
        const snap = await getDoc(doc(db, 'users', currentUser.uid));
        if (snap.exists()) {
          const data = snap.data();
          if (data?.fullName) setFullName(data.fullName);
          if (data?.phoneNumber) setPhoneNumber(data.phoneNumber);
        }
      } catch {
        // Agar Firestore read mein error aaye to existing state rahegi
      } finally {
        setInitialLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const handleSave = async () => {
    if (!fullName.trim()) {
      Alert.alert('Error', 'Please enter your full name');
      return;
    }

    const currentAuthUser = auth.currentUser || user;
    if (!currentAuthUser) {
      Alert.alert('Error', 'No logged-in user found');
      return;
    }

    setSaving(true);

    try {
      await updateProfile(currentAuthUser, {
        displayName: fullName.trim(),
      });

      await setDoc(
        doc(db, 'users', currentAuthUser.uid),
        {
          uid: currentAuthUser.uid,
          email: (currentAuthUser.email || '').toLowerCase(),
          fullName: fullName.trim(),
          phoneNumber: phoneNumber.trim(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      Alert.alert('Success', 'Profile updated successfully!');
      router.replace('/profile');
    } catch {
      Alert.alert('Error', 'Could not update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (initialLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6a1b9a" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Edit Profile</Text>

      <Text style={styles.label}>Full Name</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter full name"
        placeholderTextColor="#7a8294"
        autoCapitalize="words"
        value={fullName}
        onChangeText={setFullName}
      />

      <Text style={styles.label}>Phone Number</Text>
      <TextInput
        style={styles.input}
        placeholder="03XX-XXXXXXX"
        placeholderTextColor="#7a8294"
        keyboardType="phone-pad"
        value={phoneNumber}
        onChangeText={setPhoneNumber}
      />

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={handleSave}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.primaryButtonText}>Save Changes</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={() => router.back()}
        disabled={saving}
      >
        <Text style={styles.secondaryButtonText}>Cancel</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#6a1b9a',
    textAlign: 'center',
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#eef2f9',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    fontSize: 16,
    color: '#1f2937',
  },
  primaryButton: {
    backgroundColor: '#6a1b9a',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondaryButton: {
    borderWidth: 2,
    borderColor: '#6a1b9a',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#6a1b9a',
    fontSize: 16,
    fontWeight: 'bold',
  },
});