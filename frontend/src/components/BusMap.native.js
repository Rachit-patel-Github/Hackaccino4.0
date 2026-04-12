import React, { useEffect, useRef } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, Polyline, UrlTile } from "react-native-maps";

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

function getRouteCoordinates(bus) {
  if (!Array.isArray(bus?.stops)) {
    return [];
  }

  return bus.stops
    .map((stop) => ({
      latitude: Number(stop?.latitude),
      longitude: Number(stop?.longitude)
    }))
    .filter((stop) => Number.isFinite(stop.latitude) && Number.isFinite(stop.longitude));
}

export default function BusMap({ bus, style }) {
  const mapRef = useRef(null);
  const busCoordinate = getBusCoordinate(bus);
  const routeCoordinates = getRouteCoordinates(bus);
  const origin = routeCoordinates[0];
  const destination = routeCoordinates[routeCoordinates.length - 1];

  useEffect(() => {
    if (!mapRef.current) {
      return;
    }

    mapRef.current.animateCamera(
      {
        center: busCoordinate,
        zoom: 15
      },
      { duration: 600 }
    );
  }, [busCoordinate.latitude, busCoordinate.longitude]);

  return (
    <View style={[styles.wrapper, style]}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: busCoordinate.latitude,
          longitude: busCoordinate.longitude,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015
        }}
        mapType={Platform.OS === "android" ? "none" : "standard"}
        rotateEnabled={false}
      >
        <UrlTile
          urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maximumZ={19}
          flipY={false}
          zIndex={0}
        />

        {routeCoordinates.length > 1 ? (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor="#38BDF8"
            strokeWidth={4}
          />
        ) : null}

        {origin ? (
          <Marker
            coordinate={origin}
            pinColor="#22C55E"
            title="Route Start"
            description={bus?.from || "Starting point"}
          />
        ) : null}

        {destination ? (
          <Marker
            coordinate={destination}
            pinColor="#F97316"
            title="Route End"
            description={bus?.to || "Destination"}
          />
        ) : null}

        <Marker
          coordinate={busCoordinate}
          pinColor="#2563EB"
          title={`Bus ${bus?.busNumber || bus?.routeNumber || bus?.route || bus?.id}`}
          description="Live conductor location"
        />
      </MapView>

      <View style={styles.overlay}>
        <Text style={styles.overlayTitle}>Live Bus Location</Text>
        <Text style={styles.overlayText}>
          Updates from the conductor app are shown here in real time.
        </Text>
      </View>

      <View style={styles.attribution}>
        <Text style={styles.attributionText}>Map data (c) OpenStreetMap contributors</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: "hidden",
    backgroundColor: "#0F172A"
  },
  overlay: {
    position: "absolute",
    top: 14,
    left: 14,
    right: 14,
    padding: 12,
    borderRadius: 16,
    backgroundColor: "rgba(15, 23, 42, 0.86)",
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.25)"
  },
  overlayTitle: {
    color: "#F8FAFC",
    fontWeight: "800",
    fontSize: 14,
    marginBottom: 4
  },
  overlayText: {
    color: "#CBD5E1",
    fontSize: 12,
    lineHeight: 18
  },
  attribution: {
    position: "absolute",
    bottom: 10,
    right: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(2, 6, 23, 0.78)"
  },
  attributionText: {
    color: "#CBD5E1",
    fontSize: 11,
    fontWeight: "600"
  }
});
