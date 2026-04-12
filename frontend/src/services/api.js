import axios from "axios";
import { NativeModules, Platform } from "react-native";

const LOCALHOST_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1"]);

function extractHostFromUrl(value) {
  if (!value) {
    return "";
  }

  try {
    return new URL(value).hostname || "";
  } catch (error) {
    return "";
  }
}

function getExpoDevServerHost() {
  const scriptUrl = NativeModules?.SourceCode?.scriptURL;
  return extractHostFromUrl(scriptUrl);
}

function replaceBaseUrlHost(baseUrl, nextHost) {
  if (!baseUrl || !nextHost) {
    return baseUrl;
  }

  try {
    const parsed = new URL(baseUrl);
    parsed.hostname = nextHost;
    return parsed.toString().replace(/\/$/, "");
  } catch (error) {
    return baseUrl;
  }
}

function getWebBaseUrl() {
  if (typeof window === "undefined") {
    return "http://localhost:8080";
  }

  const hostname = (window.location.hostname || "localhost").toLowerCase();
  if (LOCALHOST_HOSTNAMES.has(hostname)) {
    const protocol = window.location.protocol === "https:" ? "https" : "http";
    return `${protocol}://${hostname}:8080`;
  }

  return `${window.location.origin}/api`;
}

function getNativeBaseUrl() {
  const expoDevServerHost = getExpoDevServerHost();
  if (expoDevServerHost) {
    return `http://${expoDevServerHost}:8080`;
  }

  if (Platform.OS === "android") {
    return "http://10.0.2.2:8080";
  }

  return "http://localhost:8080";
}

const defaultBaseUrl = Platform.select({
  web: getWebBaseUrl(),
  default: getNativeBaseUrl()
});

function resolveApiBaseUrl() {
  const configuredBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  if (!configuredBaseUrl) {
    return defaultBaseUrl;
  }

  if (Platform.OS === "web") {
    return configuredBaseUrl;
  }

  const configuredHost = extractHostFromUrl(configuredBaseUrl).toLowerCase();
  if (!LOCALHOST_HOSTNAMES.has(configuredHost)) {
    return configuredBaseUrl;
  }

  const expoDevServerHost = getExpoDevServerHost();
  if (expoDevServerHost) {
    return replaceBaseUrlHost(configuredBaseUrl, expoDevServerHost);
  }

  if (Platform.OS === "android") {
    return replaceBaseUrlHost(configuredBaseUrl, "10.0.2.2");
  }

  return configuredBaseUrl;
}

export const API_BASE_URL = resolveApiBaseUrl();

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000
});
