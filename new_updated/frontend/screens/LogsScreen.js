import { API_URL } from "../config";
import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  Modal,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function EventLogsScreen({ navigation }) {
  const [eventData, setEventData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const userEmail = await AsyncStorage.getItem("userEmail");
      if (!userEmail) return;

      const response = await fetch(
        `${API_URL}/get-detections?userEmail=${userEmail}`
      );

      const data = await response.json();
      setEventData(data);
    } catch (error) {
      console.error("Error fetching logs:", error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchLogs();
    }, [])
  );

  // ICONS
  const renderIcon = (type) => {
    if (type === "fight")
      return (
        <MaterialCommunityIcons
          name="boxing-glove"
          size={40}
          color="#D32F2F"
        />
      );

    if (type === "smoking")
      return (
        <MaterialCommunityIcons name="smoking" size={40} color="#555" />
      );

    if (type === "both")
      return <Ionicons name="warning" size={36} color="#000" />;

    return null;
  };

  // FILTER
  const filteredData = eventData.filter((event) => {
    if (filter === "All") return true;
    if (filter === "Fight") return event.detectionType === "fight";
    if (filter === "Smoking") return event.detectionType === "smoking";
    if (filter === "Both") return event.detectionType === "both";
  });

  const handleCardPress = (event) => {
    setSelectedEvent(event);
    setModalVisible(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />

      {/* HEADER */}
      <LinearGradient colors={["#0f9d58", "#00994c"]} style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={26} color="#fff" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Event Logs</Text>
      </LinearGradient>

      {/* SCROLL */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* TITLE (will now go UNDER header while scrolling) */}
        <Text style={styles.systemTitle}>
          AI-Based University{"\n"}Environment Monitoring System
        </Text>

        {/* FILTER */}
        <View style={styles.filterRow}>
          {["All", "Fight", "Smoking", "Both"].map((item) => (
            <TouchableOpacity
              key={item}
              style={[
                styles.filterBtn,
                filter === item && styles.activeFilterBtn,
              ]}
              onPress={() => setFilter(item)}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === item && styles.activeFilterText,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#0f9d58" />
        ) : (
          filteredData.map((event, index) => {
            let parsed = null;
            if (event.detectionType === "both") {
              try {
                parsed = JSON.parse(event.result);
              } catch {}
            }

            return (
              <TouchableOpacity
                key={index}
                style={styles.card}
                onPress={() => handleCardPress(event)}
              >
                <View style={styles.iconBox}>
                  {renderIcon(event.detectionType)}
                </View>

                <View style={styles.cardText}>
                  {event.detectionType !== "both" ? (
                    <>
                      <Text style={styles.cardTitle}>{event.result}</Text>
                      <Text style={styles.cardDate}>
                        🎯 {event.confidence?.toFixed(2)}%
                      </Text>
                    </>
                  ) : (
                    <>
                      <Text style={styles.cardTitle}>Multi Detection</Text>

                      {parsed?.fight && (
                        <Text style={{ color: "#D32F2F" }}>
                          🥊 {parsed.fight.confidence?.toFixed(2)}%
                        </Text>
                      )}

                      {parsed?.smoking && (
                        <Text style={{ color: "#555" }}>
                          🚬 {parsed.smoking.confidence?.toFixed(2)}%
                        </Text>
                      )}
                    </>
                  )}

                  <Text style={styles.cardDate}>
                    🕒 {new Date(event.detection_time).toLocaleString()}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        {/* VERSION */}
        <Text style={styles.versionText}>
          Final Version | © 2026 FYP Project
        </Text>
      </ScrollView>

      {/* MODAL */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Timeline Segments</Text>

            {selectedEvent?.segments?.length > 0 ? (
              selectedEvent.segments.map((seg, i) => (
                <Text key={i} style={styles.segmentText}>
                  ⏱ Start: {seg.start}s → End: {seg.end}s
                </Text>
              ))
            ) : (
              <Text>No segments available</Text>
            )}

            <TouchableOpacity
              onPress={() => setModalVisible(false)}
              style={styles.closeBtn}
            >
              <Text style={{ color: "#fff" }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// STYLES
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },

  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 140,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    paddingTop: 60,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    zIndex: 10,
  },

  backButton: { marginRight: 10 },

  headerTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "700",
    flex: 1,
    marginRight: 26,
  },

  // KEY FIX HERE 👇
  scrollContent: {
    padding: 20,
    paddingTop: 160, // allows content to scroll UNDER header
    paddingBottom: 30,
  },

  systemTitle: {
    textAlign: "center",
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 13,
  },

  filterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 18,
  },

  filterBtn: {
    flex: 1,
    marginHorizontal: 3,
    borderWidth: 1,
    borderColor: "#0f9d58",
    borderRadius: 10,
    paddingVertical: 6,
    alignItems: "center",
  },

  activeFilterBtn: {
    backgroundColor: "#0f9d58",
  },

  filterText: {
    color: "#0f9d58",
    fontWeight: "600",
  },

  activeFilterText: {
    color: "#fff",
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#ddd",
    padding: 15,
    marginBottom: 12,
    elevation: 2,
  },

  iconBox: { marginRight: 15 },

  cardText: { flex: 1 },

  cardTitle: { fontWeight: "700", fontSize: 16 },

  cardDate: { fontSize: 13, color: "#555", marginTop: 2 },

  versionText: {
    textAlign: "center",
    marginTop: 10,
    marginBottom: 25,
    color: "#4a4949ff",
    fontSize: 13,
  },

  modalContainer: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },

  modalBox: {
    backgroundColor: "#fff",
    margin: 20,
    padding: 20,
    borderRadius: 15,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10,
  },

  segmentText: {
    fontSize: 14,
    marginBottom: 5,
  },

  closeBtn: {
    marginTop: 15,
    backgroundColor: "#0f9d58",
    padding: 10,
    borderRadius: 10,
    alignItems: "center",
  },
});