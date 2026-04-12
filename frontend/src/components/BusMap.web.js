import React from "react";
import { StyleSheet } from "react-native";

const DEFAULT_COORDINATE = {
  latitude: 12.9716,
  longitude: 77.5946
};

function parseCoordinate(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function getBusCoordinate(bus) {
  return {
    latitude: parseCoordinate(bus?.latitude, DEFAULT_COORDINATE.latitude),
    longitude: parseCoordinate(bus?.longitude, DEFAULT_COORDINATE.longitude)
  };
}

function buildEmbedUrl(latitude, longitude) {
  const delta = 0.015;
  const minLongitude = longitude - delta;
  const minLatitude = latitude - delta;
  const maxLongitude = longitude + delta;
  const maxLatitude = latitude + delta;
  const bbox = [minLongitude, minLatitude, maxLongitude, maxLatitude]
    .map((value) => value.toFixed(6))
    .join("%2C");

  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude.toFixed(6)}%2C${longitude.toFixed(6)}`;
}

export default function BusMap({ bus, style }) {
  const coordinate = getBusCoordinate(bus);
  const embedUrl = buildEmbedUrl(coordinate.latitude, coordinate.longitude);
  const flattenedStyle = StyleSheet.flatten(style) || {};

  return (
    <div
      style={{
        ...styles.wrapper,
        ...flattenedStyle
      }}
    >
      <iframe
        title={`Bus ${bus?.busNumber || bus?.routeNumber || bus?.route || bus?.id} live map`}
        src={embedUrl}
        style={styles.frame}
        loading="lazy"
      />

      <div style={styles.overlay}>
        <div style={styles.overlayTitle}>Live Bus Location</div>
        <div style={styles.overlayText}>
          OpenStreetMap updates as the conductor shares their location.
        </div>
      </div>

      <div style={styles.footer}>
        <span style={styles.footerText}>
          {coordinate.latitude.toFixed(5)}, {coordinate.longitude.toFixed(5)}
        </span>
        <span style={styles.footerText}>Map data (c) OpenStreetMap contributors</span>
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#0F172A",
    borderRadius: 0
  },
  frame: {
    width: "100%",
    height: "100%",
    border: 0
  },
  overlay: {
    position: "absolute",
    top: 14,
    left: 14,
    right: 14,
    padding: "12px 14px",
    borderRadius: 16,
    backgroundColor: "rgba(15, 23, 42, 0.86)",
    border: "1px solid rgba(148, 163, 184, 0.25)"
  },
  overlayTitle: {
    color: "#F8FAFC",
    fontWeight: 800,
    fontSize: 14,
    marginBottom: 4
  },
  overlayText: {
    color: "#CBD5E1",
    fontSize: 12,
    lineHeight: 1.45
  },
  footer: {
    position: "absolute",
    bottom: 10,
    right: 10,
    display: "flex",
    gap: 6,
    alignItems: "flex-end"
  },
  footerText: {
    color: "#CBD5E1",
    fontSize: 11,
    fontWeight: 600,
    backgroundColor: "rgba(2, 6, 23, 0.78)",
    padding: "6px 10px",
    borderRadius: 999
  }
};
