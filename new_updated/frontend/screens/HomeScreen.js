import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  StatusBar,
  Modal,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, FontAwesome5 } from "@expo/vector-icons";
import { signOut } from "firebase/auth";
import { auth } from "../firebaseConfig";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";
import { API_URL } from "../config";

export default function HomeScreen() {
  const [menuVisible, setMenuVisible] = useState(false);
  const [profileVisible, setProfileVisible] = useState(false);
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [dashboardData, setDashboardData] = useState(null);

  const navigation = useNavigation();

  useFocusEffect(
    useCallback(() => {
      const fetchUser = async () => {
        const email = await AsyncStorage.getItem("userEmail");
        const name = await AsyncStorage.getItem("userName");

        setUserEmail(email || "");
        setUserName(name || "");

        if (email) {
          fetchDashboard(email);
        }
      };

      fetchUser();
    }, [])
  );

  const fetchDashboard = async (email) => {
    try {
      const res = await fetch(`${API_URL}/dashboard?userEmail=${email}`);
      const data = await res.json();
      setDashboardData(data);
    } catch (err) {
      console.log(err);
    }
  };

  const isActive = !!userEmail;

  const handleSignOut = async () => {
    Alert.alert("Logout", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          try {
            await signOut(auth);
            await AsyncStorage.clear();
            navigation.replace("Login");
          } catch (error) {
            console.log(error);
          }
        },
      },
    ]);
  };

  const goToUpload = (type) => {
    navigation.navigate("Upload", { detectionType: type });
  };

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />

      {/* HEADER (UNCHANGED) */}
      <LinearGradient colors={["#0f9d58", "#00994c"]} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => setMenuVisible(!menuVisible)}>
            <Ionicons name="menu" size={28} color="#fff" />
          </TouchableOpacity>

          <View style={styles.headerIcons}>
            <TouchableOpacity>
              <Ionicons name="notifications-outline" size={24} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setProfileVisible(true)}>
              <Image
                source={{
                  uri: "https://cdn-icons-png.flaticon.com/512/3135/3135715.png",
                }}
                style={styles.profileImage}
              />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.welcomeText}>Welcome Back!</Text>
      </LinearGradient>

      {/* MENU (UNCHANGED) */}
      {menuVisible && (
        <View style={styles.menuDropdown}>
          <TouchableOpacity onPress={handleSignOut} style={styles.menuItem}>
            <Ionicons name="log-out-outline" size={20} color="#EA4335" />
            <Text style={styles.menuText}>Logout</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* PROFILE MODAL (UNCHANGED) */}
      <Modal transparent visible={profileVisible}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Profile Info</Text>
            <Text style={styles.modalText}>Name: {userName}</Text>
            <Text style={styles.modalText}>Email: {userEmail}</Text>

            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setProfileVisible(false)}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* BODY (YOUR ORIGINAL UI UNCHANGED) */}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.appTitle}>AI-Based University</Text>
        <Text style={styles.appSubtitle}>Environment Monitoring System</Text>

        {/* CARDS (UNCHANGED) */}
        <TouchableOpacity style={styles.card} onPress={() => goToUpload("fight")}>
          <FontAwesome5 name="user-ninja" size={28} color="#000" />
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle}>Fight Detection</Text>
            <Text style={styles.cardDesc}>
              Upload video and detect time span where fight occurred.
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={20} color="#000" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => goToUpload("smoking")}>
          <FontAwesome5 name="smoking" size={28} color="#000" />
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle}>Smoking Detection</Text>
            <Text style={styles.cardDesc}>
              Upload video and detect time span where smoking occurred.
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={20} color="#000" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => goToUpload("both")}>
          <Ionicons name="warning" size={30} color="#000" />
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle}>Both Detection</Text>
            <Text style={styles.cardDesc}>
              Upload video and detect both fight and smoking activities.
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={20} color="#000" />
        </TouchableOpacity>

        {/* ========================= */}
        {/* ONLY ADDED DASHBOARD */}
        {/* ========================= */}
        <View style={styles.dashboardBox}>
          <Text style={styles.dashboardTitle}>Live Dashboard</Text>

          <Text style={styles.dashboardText}>👤 {userName}</Text>

          <Text style={styles.dashboardText}>
            Status:{" "}
            <Text style={{ color: isActive ? "#0f9d58" : "gray", fontWeight: "700" }}>
              {isActive ? "🟢 Active" : "🔴 Inactive"}
            </Text>
          </Text>

          <Text style={styles.dashboardText}>
            Last Activity: {
              (() => {
                if (!dashboardData?.lastActivity) return "No Activity";

                try {
                  const parsed = JSON.parse(dashboardData.lastActivity);

                  const fightText = parsed?.fight?.result;
                  const smokeText = parsed?.smoking?.result;

                  if (fightText && smokeText) {
                    return `Fight: ${fightText} | Smoking: ${smokeText}`;
                  }

                  return dashboardData.lastActivity;
                } catch (e) {
                  // Normal string (single detection)
                  return dashboardData.lastActivity;
                }
              })()
            }
          </Text>

          <Text style={styles.dashboardText}>
            🕒{" "}
            {dashboardData?.lastTime
              ? new Date(dashboardData.lastTime).toLocaleString()
              : "N/A"}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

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
    paddingBottom: 25,
    zIndex: 10,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerIcons: { flexDirection: "row", alignItems: "center", gap: 15 },
  profileImage: { width: 35, height: 35, borderRadius: 20, borderWidth: 2, borderColor: "#fff" },
  welcomeText: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "700",
    marginTop: 2,
    textAlign: "center",
  },
  menuDropdown: {
    position: "absolute",
    top: 85,
    left: 20,
    backgroundColor: "#fff",
    borderRadius: 10,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
    width: 120,
    zIndex: 100,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    gap: 8,
  },
  menuText: { fontSize: 15, color: "#EA4335" },
  scrollContent: { padding: 20, paddingTop: 170 },
  appTitle: { fontSize: 24, fontWeight: "700", textAlign: "center", color: "#1a1a1a" },
  appSubtitle: { fontSize: 15, textAlign: "center", color: "#555", marginBottom: 20 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#ddd",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTextContainer: { flex: 1, marginHorizontal: 10 },
  cardTitle: { fontSize: 16, fontWeight: "bold", color: "#000" },
  cardDesc: { fontSize: 13, color: "#555" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: 300,
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 20,
    alignItems: "center",
  },
  modalTitle: { fontSize: 20, fontWeight: "700", marginBottom: 10 },
  modalText: { fontSize: 16, marginBottom: 10 },
  closeButton: {
    marginTop: 10,
    backgroundColor: "#0f9d58",
    paddingHorizontal: 25,
    paddingVertical: 10,
    borderRadius: 10,
  },
  closeButtonText: { color: "#fff", fontWeight: "bold" },




  dashboardBox: {
    marginTop: 10,
    backgroundColor: "#F6F6F6",
    padding: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },

  dashboardTitle: {
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 6,
    color: "#1a1a1a",
  },

  dashboardText: {
    fontSize: 13,
    color: "#333",
    marginBottom: 3,
  },
});