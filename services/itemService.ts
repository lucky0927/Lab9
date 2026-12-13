import{
    addDoc,
    collection,
    deleteDoc,
    doc,
    onSnapshot,
    orderBy,
    query,
    updateDoc,
    serverTimestamp,
    Unsubscribe,
    Timestamp,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";

export type ItemStatus = "Lost" | "Found";

export interface ItemInput {
    title: string;
    location: string;
    contact: string;
    status: ItemStatus;
}

export interface LostAndFoundItem extends ItemInput {
    id: string;
    createdAt?: Timestamp | null;
}

const COLLECTION_NAME = "lost_items";
const itemsCollectionRef = collection(db, COLLECTION_NAME);

export const addItem = async ({
    title,
    location,
    contact,
    status
}: ItemInput): Promise<string> => {
    const docRef = await addDoc(itemsCollectionRef, {
        title: title.trim(),
        location: location.trim(),
        contact: contact.trim(),
        status: status || "Lost",
        createdAt: serverTimestamp()
    });

    return docRef.id;
};

export const subscribeToItems = (
    onData: (items: LostAndFoundItem[]) => void,
    onError?: (error: Error) => void
): Unsubscribe => {
    const q = query(itemsCollectionRef, orderBy("createdAt", "desc"));

    return onSnapshot(
        q, 
        (snapshot) => {
            const itemsList: LostAndFoundItem[] = snapshot.docs.map((docSnap) => ({
                id: docSnap.id,
            ...(docSnap.data() as Omit<LostAndFoundItem, "id">)
            }));
            onData(itemsList);
        },
        (error) => {
            if (onError) onError(error);            
        }
    );
};

export const updateItem = async (
    id: string,
    { title, location, contact, status }: ItemInput
): Promise<void> => {
    const itemDocRef = doc(db, COLLECTION_NAME, id);
    await updateDoc(itemDocRef, {
        title: title.trim(),
        location: location.trim(),
        contact: contact.trim(),
        status, 
    });
};

export const toggleItemStatus = async (
    id: string,
    currentStatus: ItemStatus
): Promise<void> => {
    const itemDocRef = doc(db, COLLECTION_NAME, id);
    const nextStatus: ItemStatus = currentStatus === "Lost" ? "Found" : "Lost";
    await updateDoc(itemDocRef, { 
        status: nextStatus });
};

export const deleteItem = async (id: string): Promise<void> => {
    const itemDocRef = doc(db, COLLECTION_NAME, id);
    await deleteDoc(itemDocRef);
};

