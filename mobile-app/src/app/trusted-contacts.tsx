import {
  addDoc,
  collection,
  deleteDoc,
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
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '../firebase';

type Contact = {
  id: string;
  name: string;
  phone: string;
  relationship: string;
};

export default function TrustedContacts() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('');
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Screen khulte hi logged-in user ke contacts Firestore se load karna
  useEffect(() => {
    fetchContacts();
  }, []);

  const fetchContacts = async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        setLoading(false);
        return;
      }

      const q = query(
        collection(db, 'trustedContacts'),
        where('userId', '==', user.uid)
      );
      const snapshot = await getDocs(q);

      const list: Contact[] = snapshot.docs.map((item) => ({
        id: item.id,
        name: item.data().name || '',
        phone: item.data().phone || '',
        relationship: item.data().relationship || 'Family',
      }));

      setContacts(list);
    } catch (error) {
      Alert.alert('Error', 'Could not load trusted contacts.');
    } finally {
      setLoading(false);
    }
  };

  // Naya contact add karna YA edit ho rahe contact ko update karna
  const handleSaveContact = async () => {
    if (!name.trim() || !phone.trim() || !relationship.trim()) {
      Alert.alert('Error', 'Please enter name, phone number, and relationship.');
      return;
    }

    if (phone.trim().length < 10) {
      Alert.alert('Error', 'Please enter a valid phone number.');
      return;
    }

    const user = auth.currentUser;
    if (!user) {
      Alert.alert('Error', 'Please login first.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        // Existing contact update karna
        const contactRef = doc(db, 'trustedContacts', editingId);
        await updateDoc(contactRef, {
          name: name.trim(),
          phone: phone.trim(),
          relationship: relationship.trim(),
        });

        setContacts((prev) =>
          prev.map((item) =>
            item.id === editingId
              ? {
                  ...item,
                  name: name.trim(),
                  phone: phone.trim(),
                  relationship: relationship.trim(),
                }
              : item
          )
        );
        setEditingId(null);
        Alert.alert('Updated', 'Trusted contact updated successfully!');
      } else {
        // Naya contact Firestore mein add karna
        const docRef = await addDoc(collection(db, 'trustedContacts'), {
          userId: user.uid,
          name: name.trim(),
          phone: phone.trim(),
          relationship: relationship.trim(),
          createdAt: serverTimestamp(),
        });

        const newContact: Contact = {
          id: docRef.id,
          name: name.trim(),
          phone: phone.trim(),
          relationship: relationship.trim(),
        };

        setContacts((prev) => [...prev, newContact]);
        Alert.alert('Success', 'Trusted contact added successfully!');
      }

      setName('');
      setPhone('');
      setRelationship('');
    } catch (error) {
      Alert.alert('Error', 'Failed to save contact. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // Edit button dabane par contact ka data input boxes mein bharna
  const startEdit = (item: Contact) => {
    setEditingId(item.id);
    setName(item.name);
    setPhone(item.phone);
    setRelationship(item.relationship);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setName('');
    setPhone('');
    setRelationship('');
  };

  // Confirmation ke baad contact delete karna
  const deleteContact = (id: string, contactName: string) => {
    Alert.alert(
      'Delete Contact',
      `Are you sure you want to remove ${contactName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'trustedContacts', id));
              setContacts((prev) => prev.filter((item) => item.id !== id));
              if (editingId === id) {
                cancelEdit();
              }
            } catch (error) {
              Alert.alert('Error', 'Could not delete contact.');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Trusted Contacts</Text>

      <TextInput
        style={styles.input}
        placeholder="Contact Name (e.g., Ammi, Sister)"
        value={name}
        onChangeText={setName}
      />

      <TextInput
        style={styles.input}
        placeholder="Phone Number (e.g., 03001234567)"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />

      <TextInput
        style={styles.input}
        placeholder="Relationship (e.g., Mother, Brother, Friend)"
        value={relationship}
        onChangeText={setRelationship}
      />

      <TouchableOpacity
        style={styles.button}
        onPress={handleSaveContact}
        disabled={saving}
      >
        <Text style={styles.buttonText}>
          {saving
            ? 'Saving...'
            : editingId
            ? 'Update Contact'
            : 'Add Contact'}
        </Text>
      </TouchableOpacity>

      {editingId && (
        <TouchableOpacity style={styles.cancelButton} onPress={cancelEdit}>
          <Text style={styles.cancelButtonText}>Cancel Edit</Text>
        </TouchableOpacity>
      )}

      <Text style={styles.heading}>
        My Contacts ({contacts.length})
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color="#6a1b9a" />
      ) : (
        <FlatList
          data={contacts}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <Text style={styles.empty}>No trusted contacts added yet.</Text>
          }
          renderItem={({ item }) => (
            <View style={styles.contactCard}>
              <View style={styles.infoBox}>
                <Text style={styles.contactName}>{item.name}</Text>
                <Text style={styles.contactRelation}>{item.relationship}</Text>
                <Text style={styles.contactPhone}>{item.phone}</Text>
              </View>

              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.editBtn}
                  onPress={() => startEdit(item)}
                >
                  <Text style={styles.edit}>Edit</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => deleteContact(item.id, item.name)}
                >
                  <Text style={styles.delete}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 20,
    paddingTop: 50,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#6a1b9a',
    textAlign: 'center',
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#6a1b9a',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  cancelButton: {
    marginTop: 8,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#6a1b9a',
  },
  cancelButtonText: {
    color: '#6a1b9a',
    fontWeight: 'bold',
    fontSize: 14,
  },
  heading: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 25,
    marginBottom: 12,
  },
  contactCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f5eff9',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  infoBox: {
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222222',
  },
  contactRelation: {
    fontSize: 13,
    color: '#6a1b9a',
    fontWeight: '600',
    marginTop: 2,
  },
  contactPhone: {
    fontSize: 14,
    color: '#555555',
    marginTop: 3,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  editBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  edit: {
    color: '#6a1b9a',
    fontWeight: 'bold',
  },
  deleteBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  delete: {
    color: '#d32f2f',
    fontWeight: 'bold',
  },
  empty: {
    color: '#777777',
    textAlign: 'center',
    marginTop: 10,
  },
});