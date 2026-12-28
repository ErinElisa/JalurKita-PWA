/* ==========================================================================
   JalurKita — Modul Peta Leaflet + OpenStreetMap (tanpa API key)
   ========================================================================== */

window.JALURKITA_MAP = (function () {
  const OSM_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
  const OSM_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';

  let homeMap = null;
  let homeMarkersLayer = null;
  let homeUserMarker = null;

  let routeMap = null;
  let routeLayerGroup = null;
  let navRiderMarker = null;

  let pickerMap = null;
  let pickerPin = null;

  function getCategoryMeta(categoryId) {
    const list = window.JALURKITA_DATA.CATEGORIES;
    return list.find((c) => c.id === categoryId) || list[0];
  }

  function getMarkerSymbol(report) {
    if (report.category === 'penutupan') {
      return report.badgeLabel && report.badgeLabel.toLowerCase().includes('sebagian') ? '½' : '✕';
    }
    if (report.category === 'jalan-rusak') return '!';
    if (report.category === 'banjir') return '≈';
    if (report.category === 'portal') return 'P';
    if (report.category === 'medan-curam') return '▲';
    return '•';
  }

  function getMarkerColor(report) {
    if (report.category === 'portal') {
      return report.portalState === 'buka' ? '#10B981' : '#EF4444';
    }
    if (report.category === 'penutupan' && report.badgeLabel && report.badgeLabel.toLowerCase().includes('sebagian')) {
      return '#F97316';
    }
    return getCategoryMeta(report.category).color;
  }

  function createReportIcon(report, isSelected) {
    const color = getMarkerColor(report);
    const symbol = getMarkerSymbol(report);
    const size = isSelected ? 40 : 32;
    const ring = isSelected ? 'box-shadow:0 0 0 4px rgba(37,99,235,0.35),0 6px 14px rgba(15,23,42,0.32);transform:scale(1.06);' : 'box-shadow:0 4px 10px rgba(15,23,42,0.28);';
    const html = `<div style="width:${size}px;height:${size}px;border-radius:12px;background:${color};color:#fff;border:2.5px solid #fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:${isSelected ? 17 : 14}px;line-height:1;${ring}">${symbol}</div>`;
    return L.divIcon({
      className: 'jk-map-marker',
      html,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2]
    });
  }

  function createUserDotIcon(isVehicle) {
    const html = isVehicle
      ? `<div class="jk-vehicle-dot"><span></span></div>`
      : `<div class="jk-user-dot"><span></span></div>`;
    return L.divIcon({
      className: 'jk-map-user-marker',
      html,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
  }

  function createEndpointIcon(kind) {
    const color = kind === 'start' ? '#10B981' : '#EF4444';
    const inner = kind === 'start' ? 'A' : 'B';
    const html = `<div style="width:28px;height:28px;border-radius:999px;background:${color};color:#fff;border:2.5px solid #fff;box-shadow:0 4px 10px rgba(15,23,42,0.28);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;">${inner}</div>`;
    return L.divIcon({
      className: 'jk-endpoint-marker',
      html,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
  }

  // ---- Home Map (Beranda) ----
  function initHomeMap(containerId, reports, options) {
    const el = document.getElementById(containerId);
    if (!el || typeof L === 'undefined') return null;

    destroyHomeMap();
    const center = window.JALURKITA_DATA.MALANG_CENTER;
    homeMap = L.map(el, {
      zoomControl: false,
      attributionControl: true
    }).setView([center.lat, center.lng], 13);

    L.tileLayer(OSM_URL, {
      attribution: OSM_ATTR,
      maxZoom: 18,
      minZoom: 11,
      crossOrigin: true
    }).addTo(homeMap);

    homeMap.attributionControl.setPosition('bottomright');
    homeMarkersLayer = L.layerGroup().addTo(homeMap);

    updateHomeMarkers(reports, options && options.selectedId, options && options.onMarkerClick);

    setTimeout(() => {
      if (homeMap) homeMap.invalidateSize();
    }, 120);
    return homeMap;
  }

  function updateHomeMarkers(reports, selectedId, onMarkerClick) {
    if (!homeMap || !homeMarkersLayer) return;
    homeMarkersLayer.clearLayers();
    reports.forEach((rep) => {
      if (rep.status !== 'verified') return;
      const marker = L.marker([rep.lat, rep.lng], {
        icon: createReportIcon(rep, rep.id === selectedId),
        zIndexOffset: rep.id === selectedId ? 500 : 100
      });
      marker.on('click', () => {
        if (onMarkerClick) onMarkerClick(rep);
      });
      marker.addTo(homeMarkersLayer);
    });
  }

  function focusHomePoint(lat, lng, zoom) {
    if (!homeMap) return;
    homeMap.flyTo([lat, lng], zoom || 15, { duration: 0.45 });
  }

  function setHomeUserMarker(lat, lng) {
    if (!homeMap) return;
    if (homeUserMarker) {
      homeUserMarker.setLatLng([lat, lng]);
    } else {
      homeUserMarker = L.marker([lat, lng], {
        icon: createUserDotIcon(false),
        zIndexOffset: 600
      }).addTo(homeMap);
    }
    homeMap.flyTo([lat, lng], 14, { duration: 0.45 });
  }

  function destroyHomeMap() {
    if (homeMap) {
      homeMap.remove();
      homeMap = null;
      homeMarkersLayer = null;
      homeUserMarker = null;
    }
  }

  // ---- Route & Navigation Map (Hasil Rute / Navigasi) ----
  function initRouteMap(containerId, routes, selectedRouteId, verifiedReports, onRouteClick) {
    const el = document.getElementById(containerId);
    if (!el || typeof L === 'undefined') return null;

    destroyRouteMap();
    const center = window.JALURKITA_DATA.MALANG_CENTER;
    routeMap = L.map(el, {
      zoomControl: false,
      attributionControl: true
    }).setView([center.lat, center.lng], 13);

    L.tileLayer(OSM_URL, {
      attribution: OSM_ATTR,
      maxZoom: 18,
      minZoom: 11,
      crossOrigin: true
    }).addTo(routeMap);

    routeLayerGroup = L.layerGroup().addTo(routeMap);
    renderRouteLayers(routes, selectedRouteId, verifiedReports, onRouteClick);

    setTimeout(() => {
      if (routeMap) routeMap.invalidateSize();
    }, 120);
    return routeMap;
  }

  function renderRouteLayers(routes, selectedRouteId, verifiedReports, onRouteClick) {
    if (!routeMap || !routeLayerGroup) return;
    routeLayerGroup.clearLayers();
    navRiderMarker = null;

    // Gambar rute non-aktif terlebih dahulu
    routes
      .filter((r) => r.id !== selectedRouteId)
      .forEach((r) => {
        const line = L.polyline(r.coords, {
          color: '#64748B',
          weight: 5,
          opacity: 0.55,
          dashArray: '8 8'
        }).addTo(routeLayerGroup);
        if (onRouteClick) {
          line.on('click', () => onRouteClick(r.id));
        }
      });

    // Gambar rute aktif di atas
    const active = routes.find((r) => r.id === selectedRouteId) || routes[0];
    if (active) {
      L.polyline(active.coords, {
        color: '#FFFFFF',
        weight: 11,
        opacity: 0.92
      }).addTo(routeLayerGroup);

      L.polyline(active.coords, {
        color: active.color || '#2563EB',
        weight: 6.5,
        opacity: 0.98
      }).addTo(routeLayerGroup);

      const start = active.coords[0];
      const end = active.coords[active.coords.length - 1];
      L.marker(start, { icon: createEndpointIcon('start'), zIndexOffset: 400 }).addTo(routeLayerGroup);
      L.marker(end, { icon: createEndpointIcon('end'), zIndexOffset: 400 }).addTo(routeLayerGroup);

      // Marker kendala di sepanjang rute
      (verifiedReports || []).forEach((rep) => {
        if ((active.hazardRefs || []).includes(rep.id) || rep.status === 'verified') {
          const isOnActive = (active.hazardRefs || []).includes(rep.id);
          if (isOnActive) {
            L.marker([rep.lat, rep.lng], {
              icon: createReportIcon(rep, true),
              zIndexOffset: 450
            })
              .bindTooltip(`${rep.title} — ${rep.badgeLabel}`, { direction: 'top' })
              .addTo(routeLayerGroup);
          }
        }
      });

      const bounds = L.latLngBounds(active.coords);
      routeMap.fitBounds(bounds, { padding: [36, 36] });
    }
  }

  function updateNavRiderPosition(lat, lng, shouldCenter) {
    if (!routeMap) return;
    if (!navRiderMarker) {
      navRiderMarker = L.marker([lat, lng], {
        icon: createUserDotIcon(true),
        zIndexOffset: 700
      }).addTo(routeMap);
    } else {
      navRiderMarker.setLatLng([lat, lng]);
    }
    if (shouldCenter) {
      routeMap.panTo([lat, lng], { animate: true, duration: 0.5 });
    }
  }

  function destroyRouteMap() {
    if (routeMap) {
      routeMap.remove();
      routeMap = null;
      routeLayerGroup = null;
      navRiderMarker = null;
    }
  }

  // ---- Picker Map (Geser Lokasi di Buat Laporan) ----
  function initPickerMap(containerId, initialLat, initialLng, onMove) {
    const el = document.getElementById(containerId);
    if (!el || typeof L === 'undefined') return null;

    destroyPickerMap();
    pickerMap = L.map(el, {
      zoomControl: true,
      attributionControl: true
    }).setView([initialLat, initialLng], 15);

    L.tileLayer(OSM_URL, {
      attribution: OSM_ATTR,
      maxZoom: 18,
      minZoom: 11,
      crossOrigin: true
    }).addTo(pickerMap);

    pickerPin = L.marker([initialLat, initialLng], {
      draggable: true,
      icon: L.divIcon({
        className: 'jk-picker-pin',
        html: `<div style="width:34px;height:34px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#2563EB;border:3px solid #fff;box-shadow:0 6px 14px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;"><div style="width:10px;height:10px;border-radius:999px;background:#FACC15;transform:rotate(45deg);"></div></div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 34]
      })
    }).addTo(pickerMap);

    const notify = (lat, lng) => {
      if (onMove) onMove(lat, lng);
    };

    pickerPin.on('dragend', () => {
      const pos = pickerPin.getLatLng();
      notify(pos.lat, pos.lng);
    });

    pickerMap.on('click', (ev) => {
      pickerPin.setLatLng(ev.latlng);
      notify(ev.latlng.lat, ev.latlng.lng);
    });

    setTimeout(() => {
      if (pickerMap) pickerMap.invalidateSize();
    }, 150);
    return pickerMap;
  }

  function destroyPickerMap() {
    if (pickerMap) {
      pickerMap.remove();
      pickerMap = null;
      pickerPin = null;
    }
  }

  function destroyAll() {
    destroyHomeMap();
    destroyRouteMap();
    destroyPickerMap();
  }

  return {
    getCategoryMeta,
    getMarkerSymbol,
    getMarkerColor,
    initHomeMap,
    updateHomeMarkers,
    focusHomePoint,
    setHomeUserMarker,
    destroyHomeMap,
    initRouteMap,
    renderRouteLayers,
    updateNavRiderPosition,
    destroyRouteMap,
    initPickerMap,
    destroyPickerMap,
    destroyAll
  };
})();
