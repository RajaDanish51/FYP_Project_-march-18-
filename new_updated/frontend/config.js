import Constants from "expo-constants";

const getLocalIP = () => {
  const localIp = Constants.expoConfig?.hostUri || Constants.manifest?.debuggerHost;
  return localIp ? localIp.split(":")[0] : "127.0.0.1";
};
export const API_URL = `http://${getLocalIP()}:5000`;