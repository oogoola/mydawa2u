import { db } from "@/lib/firebase";
import { collection, addDoc, getDocs, query } from "firebase/firestore";

export interface Drug {
  id?: string;
  name: string;
  activeIngredient: string;
  strength?: string;
  category: string;
  prescriptionRequired: boolean;
  priceKsh: number;
  form: string;
  packSize?: string;
  inStock: boolean;
  warningText?: string;
  image?: string;
  manufacturer?: string;
  usageDirections?: string;
  storageInfo?: string;
}

const defaultDrugs: Drug[] = [
  {
    id: 'MED-001',
    name: 'Panadol Extra',
    activeIngredient: 'Paracetamol & Caffeine',
    strength: '500mg/65mg',
    category: 'Pain & Fever',
    prescriptionRequired: false,
    priceKsh: 120,
    form: 'Tablets',
    packSize: '20 Tablets',
    inStock: true,
    manufacturer: 'Haleon / GSK',
    usageDirections: 'Follow pack instructions or pharmacist advice; do not exceed recommended daily dose.',
    storageInfo: 'Store below 25°C in a dry place away from direct sunlight.'
  },
  {
    id: 'MED-002',
    name: 'Amoxicillin Trihydrate',
    activeIngredient: 'Amoxicillin',
    strength: '500mg',
    category: 'Antimalarials & Antibiotics',
    prescriptionRequired: true,
    priceKsh: 450,
    form: 'Capsules',
    packSize: '16 Capsules',
    inStock: true,
    warningText: 'Prescription required. Complete full dosage.',
    usageDirections: 'Take strictly as prescribed and complete the full course.',
    storageInfo: 'Store in a cool, dry place below 25°C and keep out of reach of children.'
  }
];

export async function getStoredDrugs(): Promise<Drug[]> {
  try {
    const q = query(collection(db, "products"));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return defaultDrugs;
    }

    const drugs: Drug[] = [];
    querySnapshot.forEach((doc) => {
      drugs.push({ ...(doc.data() as Drug), id: doc.id });
    });
    return drugs;
  } catch (error) {
    console.error("Error fetching from Firestore, falling back:", error);
    return defaultDrugs;
  }
}

export async function saveNewDrug(newDrug: Drug): Promise<void> {
  try {
    await addDoc(collection(db, "products"), {
      ...newDrug,
      createdAt: new Date().toISOString()
    });
  } catch (error) {
    console.error("Error writing product to Firestore:", error);
    throw error;
  }
}
export interface CartItem {
  product: Drug;
  quantity: number;
  pendingVerification: boolean;
}
