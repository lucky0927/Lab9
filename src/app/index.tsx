import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  addItem,
  deleteItem,
  ItemStatus,
  LostAndFoundItem,
  subscribeToItems,
  toggleItemStatus,
  updateItem,
} from "../../services/itemService";

type FilterOption = "All" | ItemStatus;

export default function HomeScreen() {
  // Cloud data state
  const [items, setItems] = useState<LostAndFoundItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<FilterOption>("All");

  // Modal & Form state
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState<string>("");
  const [location, setLocation] = useState<string>("");
  const [contact, setContact] = useState<string>("");
  const [status, setStatus] = useState<ItemStatus>("Lost");
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Subscribe to real-time Firestore updates on mount
  useEffect(() => {
    const unsubscribe = subscribeToItems(
      (data) => {
        setItems(data);
        setLoading(false);
      },
      (error) => {
        console.error("Firestore Listener Error:", error);
        Alert.alert("Connection Error", "Could not sync with Firebase.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Filtered list based on selected tab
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
      Alert.alert("Missing Fields", "Please fill in all fields before saving.");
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
      console.error("Save Error:", error);
      Alert.alert("Error", "Failed to save item to Firebase.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (item: LostAndFoundItem) => {
    try {
      await toggleItemStatus(item.id, item.status);
    } catch (error) {
      console.error("Toggle Error:", error);
      Alert.alert("Error", "Could not update status.");
    }
  };

  const handleDelete = (item: LostAndFoundItem) => {
    Alert.alert(
      "Delete Notice",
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
              console.error("Delete Error:", error);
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
          <Ionicons name="location-outline" size={16} color="#64748b" />
          <Text style={styles.detailText}>{item.location}</Text>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="call-outline" size={16} color="#64748b" />
          <Text style={styles.detailText}>{item.contact}</Text>
        </View>

        <View style={styles.cardDivider} />

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.statusButton}
            onPress={() => handleToggleStatus(item)}
            accessibilityRole="button"
            accessibilityLabel={`Mark ${item.title} as ${isLost ? "Found" : "Lost"}`}
          >
            <Ionicons
              name={isLost ? "checkmark-circle-outline" : "help-circle-outline"}
              size={16}
              color="#2563eb"
            />
            <Text style={styles.statusButtonText}>
              {isLost ? "Mark as Found" : "Mark as Lost"}
            </Text>
          </TouchableOpacity>

          <View style={styles.iconActions}>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => openEditModal(item)}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${item.title}`}
            >
              <Ionicons name="create-outline" size={18} color="#475569" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => handleDelete(item)}
              accessibilityRole="button"
              accessibilityLabel={`Delete ${item.title}`}
            >
              <Ionicons name="trash-outline" size={18} color="#dc2626" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <StatusBar barStyle="dark-content" />

      {/* Fixed Header, Summary Stats, and Filter Chips */}
      <View style={styles.topSection}>
        <View style={styles.header}>
          <View style={styles.headerTextGroup}>
            <Text style={styles.appTitle}>Campus Lost & Found</Text>
            <Text style={styles.appSubtitle}>Live Cloud Sync via Firebase</Text>
          </View>
          <TouchableOpacity
            style={styles.postButton}
            onPress={openCreateModal}
            accessibilityRole="button"
            accessibilityLabel="Post a lost or found notice"
          >
            <Ionicons name="add" size={18} color="#ffffff" />
            <Text style={styles.postButtonText}>Post</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsRow}>
          <View style={[styles.statCard, styles.lostStatCard]}>
            <Text style={[styles.statCount, styles.lostStatCount]}>
              {lostCount}
            </Text>
            <Text style={styles.statLabel}>Lost Items</Text>
          </View>
          <View style={[styles.statCard, styles.foundStatCard]}>
            <Text style={[styles.statCount, styles.foundStatCount]}>
              {foundCount}
            </Text>
            <Text style={styles.statLabel}>Found Items</Text>
          </View>
        </View>

        <View style={styles.filterRow}>
          {(["All", "Lost", "Found"] as FilterOption[]).map((option) => (
            <TouchableOpacity
              key={option}
              style={[
                styles.filterChip,
                filter === option && styles.filterChipActive,
              ]}
              onPress={() => setFilter(option)}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === option }}
            >
              <Text
                style={[
                  styles.filterChipText,
                  filter === option && styles.filterChipTextActive,
                ]}
              >
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Scrollable Real-time Feed */}
      {loading ? (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : (
        <FlatList
          style={styles.list}
          data={filteredItems}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[
            styles.listContent,
            filteredItems.length === 0 && styles.emptyListContent,
          ]}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="cloud-done-outline" size={56} color="#cbd5e1" />
              <Text style={styles.emptyTitle}>
                {filter === "All"
                  ? "No items posted yet"
                  : `No ${filter.toLowerCase()} items yet`}
              </Text>
              <Text style={styles.emptyText}>
                {"Tap '+ Post' to add the first notice to Firebase."}
              </Text>
            </View>
          }
        />
      )}

      {/* Create / Edit Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? "Edit Notice" : "Post New Notice"}
              </Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                accessibilityRole="button"
                accessibilityLabel="Close modal"
              >
                <Ionicons name="close" size={24} color="#475569" />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Status</Text>
            <View style={styles.statusRow}>
              {(["Lost", "Found"] as ItemStatus[]).map((option) => {
                const isSelected = status === option;
                const activeStyle =
                  option === "Lost"
                    ? styles.statusOptionLostActive
                    : styles.statusOptionFoundActive;

                return (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.statusOption,
                      isSelected && activeStyle,
                    ]}
                    onPress={() => setStatus(option)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text
                      style={[
                        styles.statusOptionText,
                        isSelected && styles.statusOptionTextActive,
                      ]}
                    >
                      {option}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.inputLabel}>Item Name</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Blue Casio Calculator"
              placeholderTextColor="#94a3b8"
            />

            <Text style={styles.inputLabel}>Location</Text>
            <TextInput
              style={styles.input}
              value={location}
              onChangeText={setLocation}
              placeholder="e.g. Faculty of Science - Lab 02"
              placeholderTextColor="#94a3b8"
            />

            <Text style={styles.inputLabel}>Contact Number</Text>
            <TextInput
              style={styles.input}
              value={contact}
              onChangeText={setContact}
              placeholder="e.g. 077-1234567"
              placeholderTextColor="#94a3b8"
              keyboardType="phone-pad"
            />

            <TouchableOpacity
              style={[styles.saveButton, submitting && styles.saveButtonDisabled]}
              onPress={handleSave}
              disabled={submitting}
              accessibilityRole="button"
              accessibilityLabel={
                editingId ? "Update Notice" : "Publish to Cloud"
              }
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.saveButtonText}>
                  {editingId ? "Update Notice" : "Publish to Cloud"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  topSection: {
    backgroundColor: "#f8fafc",
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  headerTextGroup: {
    flex: 1,
    paddingRight: 12,
  },
  appTitle: {
    color: "#0f172a",
    fontSize: 22,
    fontWeight: "800",
  },
  appSubtitle: {
    color: "#64748b",
    fontSize: 13,
    marginTop: 2,
  },
  postButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: "#2563eb",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  postButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  lostStatCard: {
    backgroundColor: "#fef2f2",
  },
  foundStatCard: {
    backgroundColor: "#ecfdf5",
  },
  statCount: {
    fontSize: 22,
    fontWeight: "800",
  },
  lostStatCount: {
    color: "#dc2626",
  },
  foundStatCount: {
    color: "#16a34a",
  },
  statLabel: {
    color: "#475569",
    fontSize: 12,
    fontWeight: "500",
    marginTop: 3,
  },
  filterRow: {
    flexDirection: "row",
    gap: 8,
    paddingBottom: 4,
  },
  filterChip: {
    borderRadius: 999,
    backgroundColor: "#e2e8f0",
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  filterChipActive: {
    backgroundColor: "#0f172a",
  },
  filterChipText: {
    color: "#334155",
    fontSize: 13,
    fontWeight: "600",
  },
  filterChipTextActive: {
    color: "#ffffff",
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 24,
  },
  emptyListContent: {
    flexGrow: 1,
  },
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  emptyTitle: {
    marginTop: 12,
    color: "#475569",
    fontSize: 16,
    fontWeight: "700",
  },
  emptyText: {
    marginTop: 6,
    color: "#94a3b8",
    fontSize: 13,
    textAlign: "center",
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(15, 23, 42, 0.5)",
  },
  modalCard: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  modalTitle: {
    color: "#0f172a",
    fontSize: 19,
    fontWeight: "800",
  },
  inputLabel: {
    color: "#334155",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 6,
  },
  input: {
    height: 46,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 14,
    color: "#0f172a",
    fontSize: 14,
  },
  statusRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  statusOption: {
    flex: 1,
    height: 42,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    backgroundColor: "#ffffff",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  statusOptionLostActive: {
    borderColor: "#dc2626",
    backgroundColor: "#dc2626",
  },
  statusOptionFoundActive: {
    borderColor: "#16a34a",
    backgroundColor: "#16a34a",
  },
  statusOptionText: {
    color: "#475569",
    fontSize: 14,
    fontWeight: "600",
  },
  statusOptionTextActive: {
    color: "#ffffff",
    fontWeight: "700",
  },
  saveButton: {
    height: 48,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2563eb",
    marginTop: 4,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  itemCard: {
    width: "100%",
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 10,
    gap: 10,
  },
  itemTitle: {
    flex: 1,
    color: "#0f172a",
    fontSize: 16,
    fontWeight: "700",
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  lostBadge: {
    backgroundColor: "#fee2e2",
  },
  foundBadge: {
    backgroundColor: "#dcfce7",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "700",
  },
  lostText: {
    color: "#dc2626",
  },
  foundText: {
    color: "#16a34a",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
    gap: 7,
  },
  detailText: {
    flex: 1,
    color: "#64748b",
    fontSize: 13,
  },
  cardDivider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginTop: 6,
    marginBottom: 10,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eff6ff",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  statusButtonText: {
    color: "#2563eb",
    fontSize: 13,
    fontWeight: "600",
  },
  iconActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  editButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: "#fef2f2",
    alignItems: "center",
    justifyContent: "center",
  },
});
