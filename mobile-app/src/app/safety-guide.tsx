import { useRouter } from 'expo-router';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useState } from 'react';
import {
    Alert,
    Linking,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { auth, db } from '../firebase';

const HELPLINES = [
  { label: 'Police Emergency', number: '15' },
  { label: 'Rescue Service', number: '1122' },
  { label: 'Women Helpline', number: '1099' },
  { label: 'Ambulance / Medical', number: '115' },
];

const SAFETY_TIPS = [
  'Safar shuru karne se pehle route aur destination apne trusted contacts ke sath share karein.',
  'Raat ke waqt ya sunsaan galiyon mein main road aur well-lit route ko tarjeeh dein.',
  'Phone ki battery kam ho to journey start karne se pehle backup/power ka khayal rakhein.',
  'Kisi bhi odd situation ya delay par "Are You Safe?" / SOS alert foran trigger karein.',
];

export default function SafetyGuide() {
  const router = useRouter();
  const [reportText, setReportText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const callNumber = async (num: string) => {
    const url = `tel:${num}`;
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert('Helpline Number', `Dial ${num} from your phone dialer.`);
    }
  };

  const handleSubmitReport = async () => {
    if (!reportText.trim()) {
      Alert.alert('Error', 'Please write a safety tip, feedback, or area note.');
      return;
    }

    setSubmitting(true);
    try {
      const user = auth.currentUser;
      await addDoc(collection(db, 'safetyReports'), {
        userId: user?.uid || 'guest',
        userEmail: user?.email || '',
        note: reportText.trim(),
        createdAt: serverTimestamp(),
      });
      setReportText('');
      Alert.alert('Submitted', 'Your safety note/feedback has been recorded.');
    } catch {
      Alert.alert('Error', 'Could not save report right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Safety & Reporting</Text>
      <Text style={styles.subtitle}>
        Travel checklist, emergency numbers & safety reporting
      </Text>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Quick Emergency Helplines</Text>
        {HELPLINES.map((item) => (
          <TouchableOpacity
            key={item.number}
            style={styles.helplineRow}
            onPress={() => callNumber(item.number)}
          >
            <Text style={styles.helplineLabel}>{item.label}</Text>
            <Text style={styles.helplineNum}>Call {item.number}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Travel Safety Tips</Text>
        {SAFETY_TIPS.map((tip, index) => (
          <Text key={index} style={styles.tipItem}>
            • {tip}
          </Text>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Submit Safety Feedback / Area Note</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., Poor street lighting near link road at night..."
          value={reportText}
          onChangeText={setReportText}
          multiline
        />
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleSubmitReport}
          disabled={submitting}
        >
          <Text style={styles.primaryButtonText}>
            {submitting ? 'Submitting...' : 'Submit Safety Note'}
          </Text>
        </TouchableOpacity>
      </View>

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
    padding: 22,
    paddingTop: 34,
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#6a1b9a',
    textAlign: 'center',
    marginTop: 10,
  },
  subtitle: {
    textAlign: 'center',
    color: '#666666',
    marginTop: 4,
    marginBottom: 18,
    fontSize: 13,
  },
  card: {
    backgroundColor: '#f5eff9',
    borderRadius: 10,
    padding: 15,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4a148c',
    marginBottom: 10,
  },
  helplineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 11,
    borderRadius: 8,
    marginBottom: 8,
  },
  helplineLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#222222',
  },
  helplineNum: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#6a1b9a',
  },
  tipItem: {
    fontSize: 13,
    color: '#333333',
    marginBottom: 7,
    lineHeight: 19,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 8,
    padding: 12,
    minHeight: 75,
    textAlignVertical: 'top',
    marginBottom: 10,
    fontSize: 14,
  },
  primaryButton: {
    backgroundColor: '#6a1b9a',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 15,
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
    fontWeight: 'bold',
    fontSize: 15,
  },
});