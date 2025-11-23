import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix icon marker default Leaflet
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
import RoutingMachine from './RoutingMachine';

// --- KONFIGURASI ICON ---
let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34]
});
L.Marker.prototype.options.icon = DefaultIcon;

// --- LINK TILE PROVIDER ---
const MAP_LAYERS = {
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri &mdash; Source: Esri",
    name: "Satelit"
  },
  street: {
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution: "&copy; OpenStreetMap & Carto",
    name: "Jalan Raya"
  }
};

// --- KOMPONEN HELPER ---
function LocationMarker({ location }) {
  const map = useMap();
  useEffect(() => {
    if (location) map.flyTo(location, 16, { duration: 2 });
  }, [location, map]);
  
  return location === null ? null : (
    <Marker position={location}>
      <Popup>
        <div className="text-center font-bold">📍 Lokasi Anda</div>
      </Popup>
    </Marker>
  );
}

// --- APP UTAMA ---
function App() {
  const [shops, setShops] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [filterType, setFilterType] = useState("All");
  const [destination, setDestination] = useState(null);
  const [mapMode, setMapMode] = useState("satellite"); 

  // 1. FETCH DATA
  useEffect(() => {
    // Tambahkan timestamp agar browser tidak cache file JSON lama
    fetch('/shops.json?v=' + new Date().getTime())
      .then(response => response.json())
      .then(data => setShops(data))
      .catch(error => console.error("Gagal mengambil data:", error));
  }, []);

  // 2. GET GPS
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
        },
        (error) => {
          console.error("Error GPS:", error);
          setUserLocation([-7.7829, 110.3671]); // Default Tugu Jogja
        }
      );
    }
  }, []);

  // LOGIKA FILTER
  const filteredShops = filterType === "All" 
    ? shops 
    : shops.filter(shop => shop.type === filterType);

  const handleRoute = (lat, lng) => {
    setDestination([lat, lng]);
  };

  return (
    <div className="h-screen w-full flex flex-col bg-gray-900 overflow-hidden relative font-sans">
      
      {/* HEADER MODERN */}
      <div className="absolute top-0 left-0 right-0 z-[1000] p-4 pointer-events-none">
        <div className="max-w-4xl mx-auto flex justify-between items-start pointer-events-auto">
          <div className="bg-white/90 backdrop-blur-md border border-white/20 shadow-2xl rounded-2xl p-4 max-w-xs transition-all hover:scale-105">
            <h1 className="text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 tracking-tight">
              PrintPoint <span className="text-xs text-gray-500 font-medium block mt-1">Smart LBS Finder</span>
            </h1>
          </div>
          <button 
            onClick={() => setMapMode(mapMode === 'satellite' ? 'street' : 'satellite')}
            className="bg-gray-800/80 backdrop-blur text-white px-4 py-2 rounded-xl text-xs font-bold shadow-lg border border-gray-600"
          >
            {mapMode === 'satellite' ? '🗺️ Mode Jalan' : '🛰️ Mode Satelit'}
          </button>
        </div>
      </div>

      {/* MAP CONTAINER */}
      <div className="flex-1 relative z-10">
        {userLocation ? (
          <MapContainer center={userLocation} zoom={15} scrollWheelZoom={true} className="h-full w-full outline-none" zoomControl={false}>
            <TileLayer attribution={MAP_LAYERS[mapMode].attribution} url={MAP_LAYERS[mapMode].url} />
            
            <LocationMarker location={userLocation} />

            {destination && (
              <RoutingMachine userLocation={userLocation} destination={destination} />
            )}

            {filteredShops.map((shop) => (
              <Marker key={shop.id} position={[shop.lat, shop.lng]}>
                <Popup className="custom-popup-modern" maxWidth={250} closeButton={false}>
                  
                  {/* --- POPUP CARD --- */}
                  <div className="p-0 overflow-hidden rounded-lg">
                    {/* Header Warna Warni sesuai Tipe */}
                    <div className={`h-16 relative ${shop.type === 'Recommended' ? 'bg-gradient-to-r from-yellow-400 to-orange-500' : 'bg-gradient-to-br from-blue-500 to-purple-600'}`}>
                       <span className="absolute bottom-2 left-2 bg-white/20 backdrop-blur px-2 py-0.5 rounded text-[10px] text-white font-bold border border-white/30 shadow-sm">
                          {shop.type}
                       </span>
                       {shop.type === 'Recommended' && (
                         <span className="absolute top-2 right-2 text-lg">🏆</span>
                       )}
                    </div>
                    
                    <div className="p-3 bg-white">
                      <h3 className="font-bold text-gray-800 text-sm mb-1 leading-snug">{shop.name}</h3>
                      <p className="text-[10px] text-gray-500 line-clamp-2 mb-3">📍 {shop.address || 'Alamat tidak tersedia'}</p>
                      
                      <div className="flex items-center justify-between mb-3 bg-gray-50 p-2 rounded-lg">
                        <div className="text-xs font-bold text-gray-700">
                           💵 Rp{shop.price}
                        </div>
                        
                        {/* --- RENDER BINTANG (STAR RATING) --- */}
                        <div className="flex items-center gap-1">
                           <div className="flex text-yellow-500 text-[10px]">
                              {/* Logic Bintang Penuh */}
                              {'★'.repeat(Math.round(parseFloat(shop.rating || 0)))}
                              {/* Logic Bintang Kosong (Abu-abu) */}
                              <span className="text-gray-300">
                                {'★'.repeat(5 - Math.round(parseFloat(shop.rating || 0)))}
                              </span>
                           </div>
                           <span className="text-[10px] font-bold text-gray-500">
                             ({shop.rating})
                           </span>
                        </div>
                      </div>

                      <button 
                        onClick={() => handleRoute(shop.lat, shop.lng)}
                        className={`w-full text-white py-2 rounded-lg text-xs font-bold shadow-md transition transform active:scale-95 flex items-center justify-center gap-2
                          ${shop.type === 'Recommended' 
                            ? 'bg-gradient-to-r from-yellow-500 to-orange-600 hover:from-yellow-600 hover:to-orange-700' 
                            : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700'
                          }`}
                      >
                        🚀 Rute Sekarang
                      </button>
                    </div>
                  </div>

                </Popup>
              </Marker>
            ))}
          </MapContainer>
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center bg-gray-900 text-white relative">
             <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4 z-10"></div>
             <p className="text-sm font-light tracking-widest z-10 animate-pulse">SEARCHING GPS...</p>
          </div>
        )}
      </div>

      {/* FOOTER FILTER */}
      <div className="absolute bottom-6 left-0 right-0 z-[1000] flex flex-col items-center pointer-events-none gap-3 px-4">
        {destination && (
          <div className="pointer-events-auto bg-green-500/90 backdrop-blur text-white px-4 py-2 rounded-full shadow-xl flex items-center gap-3 animate-bounce-in">
            <span className="text-xs font-bold">Rute Aktif</span>
            <button onClick={() => setDestination(null)} className="bg-white/20 hover:bg-white/30 rounded-full w-5 h-5 flex items-center justify-center text-[10px]">✕</button>
          </div>
        )}

        <div className="pointer-events-auto bg-white/10 backdrop-blur-xl border border-white/20 p-2 rounded-2xl shadow-2xl flex gap-2 overflow-x-auto max-w-full scrollbar-hide">
          {['All', 'Recommended', '24 Jam', 'Fotokopi', 'Express', 'Jilid Hardcover'].map((type) => (
            <button
              key={type}
              onClick={() => { setFilterType(type); setDestination(null); }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap border
                ${filterType === type 
                  ? 'bg-yellow-500 border-yellow-400 text-black shadow-lg' 
                  : 'bg-gray-800/50 border-white/10 text-white hover:bg-gray-700'}`}
            >
              {type === 'Recommended' ? '🏆 Recommended' : type}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;