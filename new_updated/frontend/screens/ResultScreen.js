import { API_URL } from "../config";
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Image,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");

export default function ResultScreen({ route, navigation }) {
  const { selectedFile, detectionType } = route.params;

  const [status, setStatus] = useState("Preparing...");
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [headerTitle, setHeaderTitle] = useState("Detection Result");

  const [showAltNote, setShowAltNote] = useState(false);
  const [notesText, setNotesText] = useState("");

  // HEADER
  useEffect(() => {
    switch (detectionType) {
      case "fight":
        setHeaderTitle("Fight Detection Result");
        break;
      case "smoking":
        setHeaderTitle("Smoking Detection Result");
        break;
      case "both":
        setHeaderTitle("Fight & Smoking Detection Result");
        break;
    }
  }, []);

  // NOTE SWITCH
  useEffect(() => {
    const interval = setInterval(() => {
      setShowAltNote((p) => !p);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // API CALL
  useEffect(() => {
    const uploadAndPredict = async () => {
      try {
        const userEmail = await AsyncStorage.getItem("userEmail");

        setStatus("Uploading video...");

        const formData = new FormData();
        formData.append("video", {
          uri: selectedFile.uri,
          name: selectedFile.name,
          type: "video/mp4",
        });

        formData.append("detection_type", detectionType);
        formData.append("userEmail", userEmail);

        const response = await fetch(`${API_URL}/upload-video`, {
          method: "POST",
          body: formData,
        });

        setStatus("AI is Detecting Please Wait...");

        const data = await response.json();

        if (!response.ok || data.error) {
          setErrorMsg(data.error);
          setStatus("Failed");
          return;
        }

        const normalize = (res) => ({
          result: res?.result || "NO DETECTION",
          detection_time: res?.detection_time || "",
          segments: Array.isArray(res?.segments) ? res.segments : [],
          confidence: res?.confidence || 0,
          proof_frame: res?.proof_frame || null,
        });

        if (detectionType === "both") {
          setResult({
            fight: normalize(data.fight),
            smoking: normalize(data.smoking),
          });
        } else {
          setResult(normalize(data));
        }

        setStatus("Completed");
      } catch (e) {
        setErrorMsg("Network error");
        setStatus("Failed");
      }
    };

    uploadAndPredict();
  }, []);

  // ================= DETECTION LOGIC FIX =================
  const getStatus = (text) => {
    text = (text || "").toLowerCase();

    if (text.includes("no fight") || text.includes("no smoking")) {
      return false; // SAFE
    }
    if (text.includes("fight detected") || text.includes("smoking detected")) {
      return true; // DANGER
    }
    return false;
  };

  // ================= CARD =================
  const renderCard = (detResult, iconName, type) => {
    const text = (detResult?.result || "").toLowerCase();

    let isDetected = false;

    if (type === "fight") {
      isDetected = text.includes("fight detected") && !text.includes("no fight");
    }

    if (type === "smoking") {
      isDetected = text.includes("smoking detected") && !text.includes("no smoking");
    }

    const color = isDetected ? "#ff3b30" : "#0f9d58";

    return (
      <View style={styles.cardBox}>
        <Ionicons name={iconName} size={55} color={color} />

        <Text style={[styles.resultText, { color }]}>
          {detResult?.result}
        </Text>

        {/* DETECTION TIME (PROMINENT) */}
        {detResult?.detection_time && (
          <Text style={styles.timeBig}>
            ⏱ Detection Time: {detResult.detection_time}
          </Text>
        )}

        {/* FRAME TITLE */}
        {detResult?.proof_frame && (
          <>
            <Text style={styles.frameTitle}>Detected Frame (Proof)</Text>
            <Image
              source={{
                uri: `data:image/jpeg;base64,${detResult.proof_frame}`,
              }}
              style={styles.image}
            />
            <Text style={styles.frameSubtext}>Captured Evidence</Text>
          </>
        )}

        {/* CONFIDENCE BAR */}
        <View style={{ marginTop: 10, width: "100%" }}>
          <Text style={styles.confText}>Model Confidence</Text>
          <View style={styles.barBg}>
            <View
              style={[
                styles.barFill,
                {
                  width: `${detResult?.confidence || 0}%`,
                  backgroundColor: color,
                },
              ]}
            />
          </View>
          <Text style={{ textAlign: "right", marginTop: 4 }}>
            {detResult?.confidence?.toFixed(2) || 0}%
          </Text>
        </View>

        {/* TIMELINE PROFESSIONAL */}
        {detResult?.segments?.length > 0 && (
          <View style={{ marginTop: 16, width: "100%" }}>
            <Text style={styles.timelineTitle}>Activity Timeline</Text>
            {detResult.segments.map((s, i) => (
              <View key={i} style={styles.timelineItem}>
                <View style={[styles.timelineDot, { backgroundColor: color }]} />
                <View>
                  <Text style={styles.timelineText}>
                    Start: {s.start}s
                  </Text>
                  <Text style={styles.timelineText}>
                    End: {s.end}s
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  };

  const isRisk =
    detectionType === "both"
      ? getStatus(result?.fight?.result) || getStatus(result?.smoking?.result)
      : getStatus(result?.result);

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={["#0f9d58", "#00994c"]} style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>{headerTitle}</Text>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {!result && !errorMsg && (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#0f9d58" />
            <Text>{status}</Text>
          </View>
        )}

        {result && (
          <>
            {detectionType === "both" ? (
              <>
                <Text style={styles.sectionTitle}>Fight Detection</Text>
                {renderCard(result.fight, "alert-circle-outline", "fight")}

                <Text style={styles.sectionTitle}>Smoking Detection</Text>
                {renderCard(result.smoking, "checkmark-circle-outline", "smoking")}
              </>
            ) : (
              renderCard(
                result,
                detectionType === "fight"
                  ? "alert-circle-outline"
                  : "checkmark-circle-outline",
                detectionType
              )
            )}

            {/* AI REPORT */}
            <View style={styles.aiReportCard}>
              <Text style={styles.aiTitle}>AI Analysis Report</Text>

              <Text style={styles.aiText}>
                {showAltNote
                  ? isRisk
                    ? "System flagged abnormal activity. Attention required."
                    : "System verified safe environment."
                  : notesText || "Analysis completed successfully."}
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/* ---------------- STYLES ---------------- */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f5f5" },

  header: {
    height: 100,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },

  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
    marginLeft: 10,
  },

  scrollContent: {
    padding: 20,
    alignItems: "center",
  },

  loading: {
    marginTop: 100,
    alignItems: "center",
  },

  cardBox: {
    width: "100%",
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 15,
    alignItems: "center",
    elevation: 3,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },

  resultText: {
    fontSize: 22,
    fontWeight: "700",
    marginTop: 8,
  },

  timeBig: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "600",
    color: "#444",
  },

  frameTitle: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
  },

  frameSubtext: {
    fontSize: 12,
    color: "#999",
    marginTop: 4,
    fontStyle: "italic",
  },

  image: {
    width: width - 80,
    height: 180,
    marginTop: 8,
    borderRadius: 12,
    backgroundColor: "#f0f0f0",
  },

  confText: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 6,
    color: "#333",
  },

  barBg: {
    height: 8,
    width: "100%",
    backgroundColor: "#e0e0e0",
    borderRadius: 4,
    overflow: "hidden",
  },

  barFill: {
    height: "100%",
    borderRadius: 4,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginTop: 10,
    marginBottom: 8,
    color: "#333",
    alignSelf: "flex-start",
  },

  // Professional Timeline Styles
  timelineTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 10,
  },

  timelineItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },

  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 10,
  },

  timelineText: {
    fontSize: 13,
    color: "#555",
    fontWeight: "500",
  },

  // AI Report Styles
  aiReportCard: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 16,
    width: "100%",
    marginTop: 10,
    marginBottom: 20,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },

  aiReportHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },

  aiTitle: {
    fontSize: 16,
    fontWeight: "700",
    fontWeight: "600",
    color: "#333",
  },

  aiReportContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },

  aiText: {
    fontSize: 14,
    color: "#555",
    lineHeight: 20,
    flex: 1,
  },

  aiReportTextAlert: {
    color: "#000000",
  },
});