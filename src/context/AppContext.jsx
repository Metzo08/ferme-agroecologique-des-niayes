import React, { createContext, useState, useEffect, useRef, useCallback } from 'react';
import api, { getAdminToken, getAdminProfile, setAdminToken } from '../services/api';
import { mediaUrl } from '../utils/mediaUrl';

const normalizeItemMedia = (item) => {
  if (!item || typeof item !== 'object') return item;
  const next = { ...item };
  if (typeof next.image === 'string' && next.image) {
    next.image = mediaUrl(next.image);
  }
  if (Array.isArray(next.gallery)) {
    next.gallery = next.gallery.map((g) => (typeof g === 'string' && g ? mediaUrl(g) : g));
  }
  return next;
};

const normalizeListMedia = (list) => (Array.isArray(list) ? list.map(normalizeItemMedia) : []);

const normalizeContentMedia = (content) => {
  if (!content || typeof content !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(content)) {
    out[k] = v && typeof v === 'object' && typeof v.image === 'string' && v.image
      ? { ...v, image: mediaUrl(v.image) }
      : v;
  }
  return out;
};

export const AppContext = createContext();

// Données de secours affichées uniquement si l'API est injoignable au premier
// chargement. Elles ne sont JAMAIS renvoyées vers la base (plus de boucle de
// synchronisation ascendante : le navigateur ne fait que lire/écrire via les
// endpoints métier).
const FALLBACK_PLANTS = [
  { id: 'p1', name: 'Menthe Poivrée du Sénégal', category: 'Aromatique & Médicinale', price: 1500, stock: 120, location: 'both', soil: 'sableux-riche', water: 'fort', sun: 'mi-ombre', image: '/images/menthe_poivree.webp', description: 'Plante aromatique incontournable pour le thé traditionnel sénégalais (Ataya). Très facile à cultiver.', tips: 'Arroser abondamment matin et soir. Préfère un sol riche en compost.' },
  { id: 'p2', name: 'Moringa Oleifera (Nébédaye)', category: 'Aromatique & Médicinale', price: 3500, stock: 85, location: 'both', soil: 'sableux', water: 'faible', sun: 'plein-soleil', image: '/images/moringa.webp', description: "Arbre miracle de l'agroécologie sénégalaise. Toutes les parties (feuilles, graines) sont comestibles et nutritives.", tips: 'Supporte très bien la sécheresse. Arrosage modéré nécessaire uniquement au départ.' },
  { id: 'p4', name: 'Manguier Kent (Greffé)', category: 'Fruitier & Maraîcher', price: 8500, stock: 60, location: 'mboro', soil: 'sableux-profond', water: 'moyen', sun: 'plein-soleil', image: '/images/manguier_kent.webp', description: "Manguier d'excellente qualité produisant de grosses mangues juteuses et sans fibres. Idéal pour les vergers des Niayes.", tips: "Le plant greffé produit dès sa 2ème ou 3ème année. Fertiliser au compost à chaque début d'hivernage." },
];

const FALLBACK_EQUIPMENT = [
  { id: 'e2', name: 'Compost Organique des Niayes (Sac 25kg)', category: 'Fertilisants', location: 'mboro', price: 3500, stock: 500, image: '/images/compost.webp', description: 'Compost organique de qualité supérieure fabriqué sur nos fermes de Mboro par compostage aérobie.', specs: 'Riche en azote, phosphore et potassium organique. 100% naturel sans additifs chimiques.' },
  { id: 'e5', name: 'Miel Pur des Niayes (500g)', category: 'Apiculture', location: 'mboro', price: 4500, stock: 45, image: '/images/honey.webp', description: 'Miel pur et brut récolté dans nos ruches. Notes florales intenses d\'eucalyptus et de baobab.', specs: 'Non pasteurisé, extrait à froid pour conserver toutes ses propriétés antibactériennes.' },
];

const FALLBACK_TRAININGS = [
  { id: 't1', title: 'Perma-Niayes : Initiation à la permaculture sahélienne', location: 'Mboro (Khondio)', duration: '3 jours (vendredi - dimanche)', date: '12 - 14 Juin 2026', price: 45000, availablePlaces: 12, image: '/images/training.webp', description: 'Apprenez à concevoir un écosystème nourricier productif en zone sahélienne : gestion de l\'eau, paillage, fertilité des sols sablonneux.' },
];

const FALLBACK_CAMPING = [
  { id: 'c1', name: 'Emplacement nu sous les eucalyptus', type: 'Nu', price: 7500, capacity: 4, location: 'Mboro', image: '/images/camping_nu.webp', description: 'Installez votre propre tente sur un sol sablonneux et herbeux, ombragé naturellement par nos eucalyptus géants.' },
];

// Denrées alimentaires du Marché des Niayes (secours hors ligne uniquement)
const FALLBACK_DENREES = [
  { id: 'd1', name: 'Tomates fraîches des Niayes', category: 'Légumes', unite: 'kg', price: 1200, stock: 80, location: 'both', image: '/images/garden.webp', date_recolte: new Date().toISOString().slice(0,10), dlc: '', featured: true, gallery: ['/images/garden.webp','/images/ferme_1.webp'], description: 'Tomates cultivées en agroécologie sur nos parcelles de Mboro, récoltées à maturité le matin même.' },
  { id: 'd4', name: 'Tilapia frais de nos étangs', category: 'Poissons', unite: 'kg', price: 3500, stock: 40, location: 'mboro', image: '/images/fish.webp', date_recolte: new Date().toISOString().slice(0,10), dlc: '', featured: false, gallery: ['/images/fish.webp','/images/aquaponics.webp'], description: 'Tilapias élevés dans nos bassins de pisciculture, pêchés à la demande pour une fraîcheur optimale.' },
  { id: 'd6', name: 'Miel pur des Niayes (pot 500g)', category: 'Produits de la ruche', unite: 'pot', price: 4500, stock: 45, location: 'mboro', image: '/images/honey.webp', date_recolte: '', dlc: '', featured: false, gallery: ['/images/honey.webp','/images/beehives.webp'], description: 'Miel brut extrait à froid de nos ruches kényanes.' },
];

const loadCache = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    // Aucun cache : on utilise les données de secours (premier chargement hors ligne).
    if (raw === null) return normalizeListMedia(fallback);
    const parsed = JSON.parse(raw);
    // Un tableau vide est une information valide (catalogue volontairement vidé
    // par l'admin) : on ne doit PAS réinjecter les données de secours.
    return Array.isArray(parsed) ? normalizeListMedia(parsed) : normalizeListMedia(fallback);
  } catch {
    return normalizeListMedia(fallback);
  }
};

export const AppProvider = ({ children }) => {
  // ─── Catalogue (source de vérité : la base PostgreSQL via l'API) ───
  const [plants, setPlants] = useState(() => loadCache('niayes_plants', FALLBACK_PLANTS));
  const [equipment, setEquipment] = useState(() => loadCache('niayes_equipment', FALLBACK_EQUIPMENT));
  const [trainings, setTrainings] = useState(() => loadCache('niayes_trainings', FALLBACK_TRAININGS));
  const [campingSpots, setCampingSpots] = useState(() => loadCache('niayes_camping_spots', FALLBACK_CAMPING));
  const [denrees, setDenrees] = useState(() => loadCache('niayes_denrees', FALLBACK_DENREES));

  // ─── Panier ───
  const [cart, setCart] = useState(() => loadCache('niayes_cart', []));

  // ─── Données clients (admin uniquement — jamais chargées pour les visiteurs) ───
  const [campingReservations, setCampingReservations] = useState([]);
  const [trainingInscriptions, setTrainingInscriptions] = useState([]);
  const [devisRequests, setDevisRequests] = useState([]);
  const [partenariatRequests, setPartenariatRequests] = useState([]);
  const [shopOrders, setShopOrders] = useState([]);
  const [visitorCount, setVisitorCount] = useState(null);

  // ─── Filtre géographique global de navigation ───
  const [activeFermeFilter, setActiveFermeFilter] = useState('all');

  const [catalogReady, setCatalogReady] = useState(false);
  const syncingRef = useRef(false);

  const refreshCatalog = useCallback(async () => {
    syncingRef.current = true;
    try {
      const results = await Promise.allSettled([
        api.plants.fetchAll(),
        api.equipment.fetchAll(),
        api.trainings.fetchAll(),
        api.campingSpots.fetchAll(),
        api.denrees.fetchAll(),
      ]);
      if (results[0].status === 'fulfilled') setPlants(normalizeListMedia(results[0].value));
      if (results[1].status === 'fulfilled') setEquipment(normalizeListMedia(results[1].value));
      if (results[2].status === 'fulfilled') setTrainings(normalizeListMedia(results[2].value));
      if (results[3].status === 'fulfilled') setCampingSpots(normalizeListMedia(results[3].value));
      if (results[4].status === 'fulfilled') setDenrees(normalizeListMedia(results[4].value));
      return results.slice(0, 4).every((r) => r.status === 'fulfilled');
    } finally {
      syncingRef.current = false;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let retryTimer = null;
    let pollTimer = null;

    // Chargement initial + réessais (démarrage à froid Render ~50 s)
    const retryDelays = [10000, 20000, 40000];
    (async () => {
      let ok = await refreshCatalog();
      for (let i = 0; !ok && !cancelled && i < retryDelays.length; i++) {
        await new Promise((r) => { retryTimer = setTimeout(r, retryDelays[i]); });
        if (cancelled) return;
        ok = await refreshCatalog();
      }
      if (!cancelled) setCatalogReady(true);
    })();

    // Rafraîchissement automatique toutes les 60 s tant que l'onglet est visible
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') refreshCatalog();
    };
    pollTimer = setInterval(refreshIfVisible, 60000);
    document.addEventListener('visibilitychange', refreshIfVisible);

    // Compteur de visiteurs réel (côté serveur, 1 par session)
    if (!sessionStorage.getItem('niayes_visited_session')) {
      sessionStorage.setItem('niayes_visited_session', 'true');
      api.visits.track().then((v) => {
        if (!cancelled && v && v.total != null) setVisitorCount(v.total);
      }).catch(() => {});
    }

    return () => {
      cancelled = true;
      clearTimeout(retryTimer);
      clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [refreshCatalog]);

  // ── Persistance locale (cache de secours) ──
  useEffect(() => { localStorage.setItem('niayes_plants', JSON.stringify(plants)); }, [plants]);
  useEffect(() => { localStorage.setItem('niayes_equipment', JSON.stringify(equipment)); }, [equipment]);
  useEffect(() => { localStorage.setItem('niayes_trainings', JSON.stringify(trainings)); }, [trainings]);
  useEffect(() => { localStorage.setItem('niayes_camping_spots', JSON.stringify(campingSpots)); }, [campingSpots]);
  useEffect(() => { localStorage.setItem('niayes_denrees', JSON.stringify(denrees)); }, [denrees]);
  useEffect(() => { localStorage.setItem('niayes_cart', JSON.stringify(cart)); }, [cart]);

  // ── Actions panier ──
  const addToCart = (item, type = 'plant') => {
    setCart((prev) => {
      const exists = prev.find((i) => i.id === item.id);
      if (exists) return prev.map((i) => (i.id === item.id ? { ...i, qty: Math.min(i.qty + 1, i.stock || 99) } : i));
      return [...prev, { ...item, qty: 1, itemType: type }];
    });
  };

  const removeFromCart = (id) => setCart((prev) => prev.filter((item) => item.id !== id));

  const updateCartQty = (id, val) => {
    if (val <= 0) {
      removeFromCart(id);
      return;
    }
    setCart((prev) => prev.map((i) => (i.id === id ? { ...i, qty: val } : i)));
  };

  const clearCart = () => setCart([]);

  // Passer commande : le serveur recalcule tout et décrémente les stocks.
  const checkoutCart = async (customerInfo) => {
    const payload = {
      nom_client: customerInfo.name,
      telephone: customerInfo.phone,
      delivery_mode: customerInfo.delivery_mode || '',
      delivery_slot: customerInfo.delivery_slot || '',
      items: cart.map((i) => ({ id: i.id, qty: i.qty, itemType: i.itemType })),
    };
    const order = await api.orders.create(payload);
    clearCart();
    await refreshCatalog(); // met à jour les stocks affichés
    return order;
  };

  // Inscription formation : le serveur décrémente les places.
  const enrollInTraining = async (participantInfo, trainingId, option = 'full') => {
    const inscription = await api.inscriptions.create({
      trainingId,
      option,
      nom_apprenant: participantInfo.name,
      telephone: participantInfo.phone,
      email: participantInfo.email,
    });
    await refreshCatalog();
    return inscription;
  };

  // Réservation camping : le serveur vérifie les chevauchements de dates.
  const bookCampingSpot = async (bookingInfo, spotId, dateDebut, dateFin) => {
    const reservation = await api.reservations.create({
      spotId,
      dateDebut,
      dateFin,
      nom_client: bookingInfo.name,
      telephone: bookingInfo.phone,
      email: bookingInfo.email,
    });
    return reservation;
  };

  const submitDevisRequest = async (devisInfo) => {
    return api.devis.create({
      nom_demandeur: devisInfo.name,
      entreprise_collectivite: devisInfo.company || 'Particulier',
      email: devisInfo.email,
      telephone: devisInfo.phone,
      type_service: devisInfo.serviceType,
      details_projet: devisInfo.details,
    });
  };

  // Demande de partenariat : persistée en base (visible dans l'espace admin)
  const submitPartenariatRequest = async (form) => {
    return api.partenariat.create({
      nom_demandeur: form.name,
      email: form.email,
      telephone: form.phone,
      type_partenariat: form.type,
      message: form.message,
    });
  };

  // ── Administration CRUD (écrit directement en base via l'API) ──
  // Une session expirée (401) déconnecte proprement l'admin et prévient l'appelant.
  const SESSION_ERROR = 'Votre session administrateur a expiré. Reconnectez-vous.';
  const requireAdmin = () => {
    if (!getAdminToken()) throw new Error(SESSION_ERROR);
  };
  const handleAdminError = (err) => {
    if (err && err.status === 401) {
      setAdminToken(null);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('ferme:admin-session-expired'));
      }
      throw new Error(SESSION_ERROR);
    }
    throw err;
  };

  // Après chaque écriture, on recharge le catalogue pour que la modification soit
  // immédiatement visible (sinon elle n'apparaissait qu'au prochain rafraîchissement).
  const mutate = async (operation) => {
    requireAdmin();
    try {
      const result = await operation();
      await refreshCatalog();
      return result;
    } catch (err) {
      return handleAdminError(err);
    }
  };

  const adminAddPlant = async (newPlant) => mutate(() => api.plants.add(newPlant));
  const adminAddEquipment = async (newEquip) => mutate(() => api.equipment.add(newEquip));
  const adminAddTraining = async (newTraining) => mutate(() => api.trainings.add(newTraining));
  const adminAddCampingSpot = async (newSpot) => mutate(() => api.campingSpots.add(newSpot));
  const adminAddDenree = async (newDenree) => mutate(() => api.denrees.add(newDenree));

  const adminUpdatePlant = async (id, data) => mutate(() => api.plants.update(id, data));
  const adminUpdateEquipment = async (id, data) => mutate(() => api.equipment.update(id, data));
  const adminUpdateTraining = async (id, data) => mutate(() => api.trainings.update(id, data));
  const adminUpdateCampingSpot = async (id, data) => mutate(() => api.campingSpots.update(id, data));
  const adminUpdateDenree = async (id, data) => mutate(() => api.denrees.update(id, data));

  const adminDeletePlant = async (id) => mutate(() => api.plants.remove(id));
  const adminDeleteEquipment = async (id) => mutate(() => api.equipment.remove(id));
  const adminDeleteTraining = async (id) => mutate(() => api.trainings.remove(id));
  const adminDeleteCampingSpot = async (id) => mutate(() => api.campingSpots.remove(id));
  const adminDeleteDenree = async (id) => mutate(() => api.denrees.remove(id));

  // ── CMS éditorial : contenus modifiables (textes + photos) ──
  const [siteContent, setSiteContent] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('niayes_content') || 'null');
      return parsed && typeof parsed === 'object' ? normalizeContentMedia(parsed) : {};
    } catch {
      return {};
    }
  });

  const loadSiteContent = useCallback(async () => {
    try {
      const content = await api.content.fetchAll();
      if (content && typeof content === 'object') {
        const normalized = normalizeContentMedia(content);
        setSiteContent(normalized);
        localStorage.setItem('niayes_content', JSON.stringify(normalized));
      }
    } catch {
      // cache local conservé
    }
  }, []);

  const getContent = useCallback(
    (cle, defaut = {}) => ({ ...defaut, ...(siteContent[cle] || {}) }),
    [siteContent]
  );

  const adminUpdateContent = async (cle, valeur) => {
    requireAdmin();
    try {
      await api.content.update(cle, valeur);
      setSiteContent((prev) => ({ ...prev, [cle]: valeur }));
      localStorage.setItem('niayes_content', JSON.stringify({ ...siteContent, [cle]: valeur }));
      return true;
    } catch (err) {
      return handleAdminError(err);
    }
  };

  // ── Multi-admin : utilisateurs ──
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminProfile, setAdminProfileState] = useState(() => getAdminProfile());

  const refreshAdminProfile = useCallback(() => {
    setAdminProfileState(getAdminProfile());
  }, []);

  const loadAdminUsers = useCallback(async () => {
    requireAdmin();
    const users = await api.users.fetchAll();
    setAdminUsers(users);
    return users;
  }, []);

  const adminAddUser = async (data) => {
    requireAdmin();
    try {
      const created = await api.users.add(data);
      await loadAdminUsers();
      return created;
    } catch (err) {
      return handleAdminError(err);
    }
  };

  const adminUpdateUser = async (id, data) => {
    requireAdmin();
    try {
      const updated = await api.users.update(id, data);
      await loadAdminUsers();
      if (data.self) refreshAdminProfile();
      return updated;
    } catch (err) {
      return handleAdminError(err);
    }
  };

  const adminDeleteUser = async (id) => {
    requireAdmin();
    try {
      await api.users.remove(id);
      await loadAdminUsers();
    } catch (err) {
      return handleAdminError(err);
    }
  };

  // ── Notifications admin ──
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await api.notifications.fetchAll();
      setNotifications(Array.isArray(res.data) ? res.data : []);
      setUnreadNotifications(res.nonLues || 0);
      return res;
    } catch {
      return null;
    }
  }, []);

  const markNotificationRead = async (id) => {
    await api.notifications.markRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, lu: true } : n)));
    setUnreadNotifications((prev) => Math.max(0, prev - 1));
  };

  const markAllNotificationsRead = async () => {
    await api.notifications.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, lu: true })));
    setUnreadNotifications(0);
  };

  // ── Changement de statut (commandes, réservations, inscriptions, devis, partenariat) ──
  const adminSetStatus = async (table, id, statut) => {
    requireAdmin();
    try {
      const updated = await api.statuts.set(table, id, statut);
      await loadAdminData();
      return updated;
    } catch (err) {
      return handleAdminError(err);
    }
  };

  // Chargement du contenu CMS à l'initialisation
  useEffect(() => {
    let active = true;
    api.content.fetchAll().then((content) => {
      if (active && content && typeof content === 'object') {
        const normalized = normalizeContentMedia(content);
        setSiteContent(normalized);
        localStorage.setItem('niayes_content', JSON.stringify(normalized));
      }
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const loadAdminData = useCallback(async () => {
    try {
      const [orders, res, ins, dev, part] = await Promise.allSettled([
        api.orders.fetchAll(),
        api.reservations.fetchAll(),
        api.inscriptions.fetchAll(),
        api.devis.fetchAll(),
        api.partenariat.fetchAll(),
      ]);
      // Garde défensive : l'état doit toujours être un tableau pour que
      // les .reduce/.map/.length de l'espace admin ne cassent jamais.
      const asArray = (r) => (r.status === 'fulfilled' && Array.isArray(r.value) ? r.value : []);
      if (orders.status === 'fulfilled') setShopOrders(asArray(orders));
      if (res.status === 'fulfilled') setCampingReservations(asArray(res));
      if (ins.status === 'fulfilled') setTrainingInscriptions(asArray(ins));
      if (dev.status === 'fulfilled') setDevisRequests(asArray(dev));
      if (part.status === 'fulfilled') setPartenariatRequests(asArray(part));

      // Toutes les requêtes ont échoué en 401 : la session n'est plus valide.
      const results = [orders, res, ins, dev, part];
      if (results.every((r) => r.status === 'rejected' && r.reason?.status === 401)) {
        setAdminToken(null);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('ferme:admin-session-expired'));
        }
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  return (
    <AppContext.Provider
      value={{
        plants,
        equipment,
        trainings,
        campingSpots,
        denrees,
        cart,
        visitorCount,
        catalogReady,
        campingReservations,
        trainingInscriptions,
        devisRequests,
        partenariatRequests,
        shopOrders,
        activeFermeFilter,
        setActiveFermeFilter,
        addToCart,
        removeFromCart,
        updateCartQty,
        clearCart,
        checkoutCart,
        enrollInTraining,
        bookCampingSpot,
        submitDevisRequest,
        submitPartenariatRequest,
        adminAddPlant,
        adminAddEquipment,
        adminAddTraining,
        adminAddCampingSpot,
        adminAddDenree,
        adminUpdatePlant,
        adminUpdateEquipment,
        adminUpdateTraining,
        adminUpdateCampingSpot,
        adminUpdateDenree,
        adminDeletePlant,
        adminDeleteEquipment,
        adminDeleteTraining,
        adminDeleteCampingSpot,
        adminDeleteDenree,
        loadAdminData,
        siteContent,
        getContent,
        loadSiteContent,
        adminUpdateContent,
        adminUsers,
        adminProfile,
        refreshAdminProfile,
        loadAdminUsers,
        adminAddUser,
        adminUpdateUser,
        adminDeleteUser,
        notifications,
        unreadNotifications,
        loadNotifications,
        markNotificationRead,
        markAllNotificationsRead,
        adminSetStatus,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
