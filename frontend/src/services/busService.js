import { api } from "./api";

export async function getBuses(token) {
  const response = await api.get("/buses", {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data.buses || [];
}

export async function searchBuses(token, source, destination) {
  const response = await api.get("/buses/search", {
    headers: { Authorization: `Bearer ${token}` },
    params: { source, destination }
  });
  return response.data.buses || [];
}

export async function getStopSuggestions(token, query) {
  const response = await api.get("/buses/stops/suggestions", {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    params: { q: query }
  });
  return response.data.suggestions || [];
}

export async function getAssignedBus(token) {
  const response = await api.get("/conductor/assigned-bus", {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
}

export async function updateCrowd(token, busId, passengerCount, conductorId) {
  const response = await api.post(
    "/crowd/update",
    { busId, passengerCount, conductorId },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return response.data;
}

export async function updateBusLocation(token, busId, latitude, longitude) {
  const response = await api.post(
    "/conductor/location",
    { busId, latitude, longitude },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return response.data;
}

export async function addBus(token, payload) {
  const response = await api.post("/admin/add-bus", payload, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
}

export async function assignConductor(token, busId, conductorId) {
  const response = await api.post(
    "/admin/assign-conductor",
    { busId, conductorId },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return response.data;
}

export async function createConductor(token, payload) {
  const response = await api.post("/admin/create-conductor", payload, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
}

export async function getConductors(token) {
  const response = await api.get("/admin/conductors", {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data.conductors || [];
}

export async function deleteConductor(token, userId) {
  const response = await api.delete(`/admin/conductors/${userId}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
}

export async function deleteBus(token, busId) {
  const response = await api.delete(`/admin/buses/${busId}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
}

export async function getCrowdLogs(token) {
  const response = await api.get("/admin/crowd-logs", {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data.logs || [];
}

export async function getBus(token, busId) {
  const response = await api.get(`/bus/${busId}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  return response.data;
}
