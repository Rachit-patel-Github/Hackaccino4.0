import React from "react";
import MapView, { Marker } from "react-native-maps";

export default function BusMap({ bus, style }) {
  return (
    <MapView
      style={style}
      initialRegion={{
        latitude: Number(bus.latitude) || 12.9716,
        longitude: Number(bus.longitude) || 77.5946,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01
      }}
    >
      <Marker
        coordinate={{
          latitude: Number(bus.latitude) || 12.9716,
          longitude: Number(bus.longitude) || 77.5946
        }}
        title={`Bus ${bus.busNumber || bus.routeNumber || bus.route || bus.id}`}
      />
    </MapView>
  );
}
