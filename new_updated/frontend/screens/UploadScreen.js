import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  SafeAreaView,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { API_URL } from '../config';

export default function UploadScreen({ navigation, route }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [detectionType, setDetectionType] = useState('fight');
  const [headerTitle, setHeaderTitle] = useState('Upload Video');
  const [titleText, setTitleText] = useState('Ready to Analyze Your Environment?');
  const [subtitleText, setSubtitleText] = useState('Upload a video from your gallery to get started.');

  useEffect(() => {
    const type = route.params?.detectionType || 'fight';
    setDetectionType(type);

    switch (type) {
      case 'fight':
        setHeaderTitle('Fight Detection');
        setTitleText('Upload video to detect fight activity');
        setSubtitleText('Our AI will analyze the video and detect fighting scenes.');
        break;
      case 'smoking':
        setHeaderTitle('Smoking Detection');
        setTitleText('Upload video to detect smoking activity');
        setSubtitleText('Our AI will detect smoking scenes in your video.');
        break;
      case 'both':
        setHeaderTitle('Fight & Smoking Detection');
        setTitleText('Upload video to detect fight & smoking');
        setSubtitleText('Our AI will detect both fight and smoking activities.');
        break;
      default:
        break;
    }
  }, [route.params]);

  // ✅ PICK VIDEO FUNCTION
  const pickVideo = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'video/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled) {
        const file = result.assets[0];

        if (file.size > 200 * 1024 * 1024) {
          Alert.alert('File too large', 'Please select a video under 200MB');
          return;
        }

        setSelectedFile({
          uri: file.uri,
          name: file.name,
          size: file.size,
          mimeType: file.mimeType || 'video/mp4',
        });
      } else {
        setSelectedFile(null);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to pick video');
    }
  };

  // Submit and save detection
  const handleSubmit = async () => {
    if (!selectedFile) {
      Alert.alert("Error", "Please select a video first");
      return;
    }

    navigation.navigate("Result", {
      selectedFile,
      detectionType,
    });
  };
  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#0f9d58', '#00994c']} style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={26} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{headerTitle}</Text>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Detection Type Selector */}
        <View style={styles.typeSelector}>
          {['fight', 'smoking', 'both'].map((type) => (
            <TouchableOpacity
              key={type}
              onPress={() => setDetectionType(type)}
              style={[
                styles.typeButton,
                detectionType === type && styles.typeButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.typeButtonText,
                  detectionType === type && styles.typeButtonTextActive,
                ]}
              >
                {type.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Title */}
        <Text style={styles.title}>{titleText}</Text>
        <Text style={styles.subtitle}>{subtitleText}</Text>

        {/* Upload Box */}
        <TouchableOpacity style={styles.uploadBox} onPress={pickVideo}>
          <MaterialCommunityIcons name="cloud-upload-outline" size={48} color="#0f9d58" />
          <Text style={styles.uploadText}>Tap to select a video</Text>
          <Text style={styles.maxSize}>Max file size: 200MB</Text>
        </TouchableOpacity>

        {/* Selected File */}
        <View style={styles.selectedFileBox}>
          {selectedFile ? (
            <Text style={styles.selectedFileText}>
              ✅ Selected: {selectedFile.name}
            </Text>
          ) : (
            <Text style={styles.noFileText}>⚠️ No file selected yet</Text>
          )}
        </View>

        {/* Supported Formats Info */}
        <View style={styles.formatBox}>
          <Text style={styles.formatTitle}>Supported Video Formats</Text>

          <View style={styles.formatRow}>
            <View style={styles.formatItem}>
              <Ionicons name="videocam" size={20} color="#0f9d58" />
              <Text style={styles.formatText}>MP4</Text>
            </View>

            <View style={styles.formatItem}>
              <Ionicons name="videocam" size={20} color="#0f9d58" />
              <Text style={styles.formatText}>MOV</Text>
            </View>

            <View style={styles.formatItem}>
              <Ionicons name="videocam" size={20} color="#0f9d58" />
              <Text style={styles.formatText}>MKV</Text>
            </View>
          </View>
        </View>

        {/* Submit */}
        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitButtonText}>Submit for Analysis</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    height: 140,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    paddingTop: 60,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: { marginRight: 10 },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#fff' },
  content: { padding: 20, paddingBottom: 100 },
  typeSelector: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 20 },
  typeButton: { paddingVertical: 8, paddingHorizontal: 18, borderRadius: 10, borderWidth: 1, borderColor: '#ccc' },
  typeButtonActive: { backgroundColor: '#0f9d58', borderColor: '#0f9d58' },
  typeButtonText: { fontWeight: '600', color: '#000' },
  typeButtonTextActive: { color: '#fff' },
  title: { fontSize: 20, fontWeight: '700', textAlign: 'center', color: '#1a1a1a', marginBottom: 8 },
  subtitle: { fontSize: 14, textAlign: 'center', color: '#666', marginBottom: 25 },
  uploadBox: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 2, borderColor: '#0f9d58', borderStyle: 'dashed', paddingVertical: 45, alignItems: 'center', marginBottom: 10 },
  uploadText: { fontSize: 16, fontWeight: '600', color: '#1a1a1a', marginTop: 10 },
  maxSize: { fontSize: 13, color: '#777' },
  selectedFileBox: { backgroundColor: '#E8F5E9', padding: 12, borderRadius: 8, marginBottom: 20, alignItems: 'center' },
  selectedFileText: { fontSize: 14, color: '#1a1a1a', fontWeight: '600' },
  noFileText: { fontSize: 14, color: '#999', fontStyle: 'italic' },
  submitButton: { backgroundColor: '#0f9d58', borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  submitButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },


  formatBox: {
  backgroundColor: '#F6F6F6',
  borderRadius: 12,
  paddingVertical: 14,
  paddingHorizontal: 10,
  marginBottom: 15,
  borderWidth: 1,
  borderColor: '#e0e0e0',
},

formatTitle: {
  fontSize: 18,
  fontWeight: '700',
  color: '#1a1a1a',
  textAlign: 'center',
  marginBottom: 12,
},

formatRow: {
  flexDirection: 'row',
  justifyContent: 'space-evenly',
  alignItems: 'center',
},

formatItem: {
  alignItems: 'center',
  justifyContent: 'center',
  gap: 4,
},

formatText: {
  fontSize: 15,
  color: '#333',
  fontWeight: '600',
},
});