import React, { useEffect, useMemo, useState } from "react";
import { 
  Text, 
  View, 
  StyleSheet,
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StatusBar,
  TextInput,
  TouchableOpacity,
 } from "react-native";
 import { SafeAreaView } from "react-native-safe-area-context";
 import { Ionicons } from "@expo/vector-icons";
 import {
  addItem,
  subscribeToItems,
  toggleItemStatus,
  deleteItem,
  ItemStatus,
  LostAndFoundItem,
  updateItem,
} from "../../services/itemService";

type FilterOption = "All" | ItemStatus;
 

export default function HomeScreen() {
  const [items, setItems] = useState<LostAndFoundItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<FilterOption>("All");
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState<string>("");
  const [location, setLocation] = useState<string>("");
  const [contact, setContact] = useState<string>("");
  const [status, setStatus] = useState<ItemStatus>("Lost");
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const unsubscribe = subscribeToItems(
      (data) => {
        setItems(data);
        setLoading(false);
      },
      (error) => {
        console.error("Firestore Listner Error:", error);
        Alert.alert("Connection Error", "Could not sync with Firebase.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const filteredItems = useMemo(() => {
    if (filter === "All") return items;
    return items.filter((item) => item.status === filter);
  }, [items, filter]);

  const lostCount = items.filter((i) => i.status === "Lost").length;
  const foundCount = items.filter((i) => i.status === "Found").length;

  const openCreateModal = () => {
    setEditingId(null);
    setTitle("");
    setLocation("");
    setContact("");
    setStatus("Lost");
    setModalVisible(true);
  };

  const openEditModal = (item: LostAndFoundItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setLocation(item.location);
    setContact(item.contact);
    setStatus(item.status);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!title.trim() || !location.trim() || !contact.trim()) {
      Alert.alert("Missing Fields", "Please fill in all fields.");
      return;
    }
  
    try {
      setSubmitting(true);
      if (editingId) {
        await updateItem(editingId, { title, location, contact, status });
      } else {
        await addItem({ title, location, contact, status });
      }
      setModalVisible(false);
    } catch (error) {
      console.error(" Save Error", error);
      Alert.alert("Error", "Failed t\to save item to Firebase.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (item: LostAndFoundItem) => {
    try {
      await toggleItemStatus(item.id, item.status);
    } catch (error) {
      console.error("Toggle Error", error);
      Alert.alert("Error", "Could not update status.");
    }
  };

  const handleDelete = (item: LostAndFoundItem) => {
    Alert.alert(
      "Confirm Delete",
      `Are you sure you want to delete "${item.title}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteItem(item.id);
            } catch (error) {
              console.error("Delete Error", error);
              Alert.alert("Error", "Could not delete item.");
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: LostAndFoundItem }) => {
    const isLost = item.status === "Lost";
    return (
      <View style={styles.itemCard}>
        <View style={styles.itemHeader}>
          <Text style={styles.itemTitle}>{item.title}</Text>
          <View
            style={[
              styles.statusBadge,
              isLost ? styles.lostBadge : styles.foundBadge,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                isLost ? styles.lostText : styles.foundText,
              ]}
            >
              {item.status}
            </Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="location-outline" size={18} color="#64748b" />
          <Text style={styles.detailText}>{item.location}</Text>
        </View>
        <View style={styles.detailRow}>
          <Ionicons name="call-outline" size={18} color="#64748b" />
          <Text style={styles.detailText}>{item.contact}</Text>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionButton, styles.statusButton]}
            onPress={() => handleToggleStatus(item)}
            accessibilityRole="button"
            accessibilityLabel={`Mark ${item.title} as ${isLost ? "Found" : "Lost"}`}
          >
            <Ionicons
              name={isLost ? "checkmark-circle-outline" : "search-outline"}
              size={17}
              color="#ffffff"
            />
            <Text style={styles.statusButtonText}>
              Mark {isLost ? "Found" : "Lost"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.editButton]}
            onPress={() => openEditModal(item)}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${item.title}`}
          >
            <Ionicons name="create-outline" size={18} color="#2563eb" />
            <Text style={styles.editButtonText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => handleDelete(item)}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${item.title}`}
          >
            <Ionicons name="trash-outline" size={18} color="#dc2626" />
            <Text style={styles.deleteButtonText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  itemCard: {
    width: "100%",
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 12,
  },
  itemTitle: {
    flex: 1,
    color: "#0f172a",
    fontSize: 18,
    fontWeight: "700",
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  lostBadge: {
    backgroundColor: "#fef2f2",
  },
  foundBadge: {
    backgroundColor: "#ecfdf5",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "700",
  },
  lostText: {
    color: "#dc2626",
  },
  foundText: {
    color: "#059669",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
  },
  detailText: {
    flex: 1,
    color: "#475569",
    fontSize: 14,
  },
  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
  },
  actionButton: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    paddingHorizontal: 10,
    gap: 5,
  },
  statusButton: {
    flex: 1,
    backgroundColor: "#2563eb",
  },
  statusButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
  },
  editButton: {
    backgroundColor: "#eff6ff",
  },
  editButtonText: {
    color: "#2563eb",
    fontSize: 13,
    fontWeight: "600",
  },
  deleteButton: {
    backgroundColor: "#fef2f2",
  },
  deleteButtonText: {
    color: "#dc2626",
    fontSize: 13,
    fontWeight: "600",
  },
});
