import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    Alert,
    Linking,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

type OrgItem = {
  id: string;
  name: string;
  category: 'Police' | 'Rescue' | 'Helpline' | 'Hospital';
  phone: string;
  area: string;
  verified: boolean;
};

const ORGANIZATIONS: OrgItem[] = [
  {
    id: 'org-1',
    name: 'Punjab Police Emergency Response',
    category: 'Police',
    phone: '15',
    area: 'Gujrat / All Punjab',
    verified: true,
  },
  {
    id: 'org-2',
    name: 'Rescue 1122 Emergency Service',
    category: 'Rescue',
    phone: '1122',
    area: 'District Wide Rapid Response',
    verified: true,
  },
  {
    id: 'org-3',
    name: 'Women Helpline & Protection Desk',
    category: 'Helpline',
    phone: '1099',
    area: '24/7 Women Assistance',
    verified: true,
  },
  {
    id: 'org-4',
    name: 'Aziz Bhatti Shaheed / District Hospital',
    category: 'Hospital',
    phone: '115',
    area: 'Emergency Medical & Ambulance',
    verified: true,
  },
];

const CATEGORIES: Array<'All' | 'Police' | 'Rescue' | 'Helpline' | 'Hospital'> = [
  'All',
  'Police',
  'Rescue',
  'Helpline',
  'Hospital',
];

export default function Organizations() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<
    'All' | 'Police' | 'Rescue' | 'Helpline' | 'Hospital'
  >('All');

  const filteredList =
    selectedCategory === 'All'
      ? ORGANIZATIONS
      : ORGANIZATIONS.filter((o) => o.category === selectedCategory);

  const handleCall = async (org: OrgItem) => {
    const url = `tel:${org.phone}`;
    const ok = await Linking.canOpenURL(url);
    if (ok) {
      await Linking.openURL(url);
    } else {
      Alert.alert(org.name, `Emergency Contact: ${org.phone}`);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Govt & Verified Orgs</Text>
      <Text style={styles.subtitle}>
        Admin-verified emergency & support organizations
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterRow}
      >
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <TouchableOpacity
              key={cat}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {filteredList.map((org) => (
        <View key={org.id} style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.orgName}>{org.name}</Text>
            <Text style={styles.badge}>
              {org.verified ? 'Verified' : 'Pending'}
            </Text>
          </View>
          <Text style={styles.meta}>
            {org.category} • {org.area}
          </Text>
          <Text style={styles.phone}>Helpline: {org.phone}</Text>

          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => handleCall(org)}
          >
            <Text style={styles.callBtnText}>Call {org.name.split(' ')[0]}</Text>
          </TouchableOpacity>
        </View>
      ))}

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
    marginBottom: 14,
    fontSize: 13,
  },
  filterRow: {
    marginBottom: 14,
    maxHeight: 42,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#6a1b9a',
    marginRight: 8,
    backgroundColor: '#ffffff',
  },
  chipActive: {
    backgroundColor: '#6a1b9a',
  },
  chipText: {
    color: '#6a1b9a',
    fontWeight: '600',
    fontSize: 13,
  },
  chipTextActive: {
    color: '#ffffff',
  },
  card: {
    backgroundColor: '#f5eff9',
    borderRadius: 10,
    padding: 15,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  orgName: {
    flex: 1,
    fontSize: 15,
    fontWeight: 'bold',
    color: '#222222',
  },
  badge: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#2e7d32',
    backgroundColor: '#e8f5e9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  meta: {
    fontSize: 13,
    color: '#555555',
    marginTop: 5,
  },
  phone: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4a148c',
    marginTop: 4,
    marginBottom: 10,
  },
  callBtn: {
    backgroundColor: '#6a1b9a',
    padding: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  callBtnText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  backButton: {
    borderWidth: 1,
    borderColor: '#6a1b9a',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 6,
  },
  backButtonText: {
    color: '#6a1b9a',
    fontWeight: 'bold',
    fontSize: 15,
  },
});