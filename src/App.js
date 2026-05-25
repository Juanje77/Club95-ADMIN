import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, doc, addDoc, updateDoc, deleteDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyB8U78q9OabXopXBP2_TNu0AqMgi63v4sw",
  authDomain: "app-club95.firebaseapp.com",
  projectId: "app-club95",
  storageBucket: "app-club95.firebasestorage.app",
  messagingSenderId: "866738204928",
  appId: "1:866738204928:web:0caaca11ff134bf4ab43e5"
};

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);

const T = {
  primary: '#F03D00', bg: '#0A0A0A', surface: '#1A1A1A',
  border: '#2A2A2A', text: '#FFFFFF', muted: '#6B6460',
  green: '#22C55E', red: '#EF4444', surfaceAlt: '#242424',
  gold: '#D4A017', blue: '#3B82F6',
};

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const CATEGORIAS = ['Gastronomía', 'Salud', 'Ropa', 'Automotor', 'Entretenimiento', 'Servicios', 'Otro'];
const ADMIN_EMAIL = 'tu@email.com'; // Cambiá por tu email de admin

const styles = {
  root: { minHeight: '100vh', backgroundColor: T.bg, color: T.text, fontFamily: "'Segoe UI', sans-serif" },
  center: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: 28, maxWidth: 400, margin: '0 auto' },
  input: { width: '100%', backgroundColor: T.surface, borderRadius: 10, padding: 12, marginBottom: 10, color: T.text, fontSize: 14, border: `1px solid ${T.border}`, outline: 'none', boxSizing: 'border-box' },
  btn: { backgroundColor: T.primary, borderRadius: 10, padding: '10px 20px', color: '#fff', fontWeight: 700, fontSize: 13, border: 'none', cursor: 'pointer' },
  btnGhost: { backgroundColor: 'transparent', borderRadius: 10, padding: '10px 20px', color: T.muted, fontWeight: 700, fontSize: 13, border: `1px solid ${T.border}`, cursor: 'pointer' },
  btnRed: { backgroundColor: T.red, borderRadius: 10, padding: '8px 14px', color: '#fff', fontWeight: 700, fontSize: 12, border: 'none', cursor: 'pointer' },
  card: { backgroundColor: T.surface, borderRadius: 14, padding: 18, marginBottom: 12, border: `1px solid ${T.border}` },
  header: { backgroundColor: T.surface, padding: '14px 24px', borderBottom: `1px solid ${T.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  modal: { position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,.7)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 },
  modalBox: { backgroundColor: T.surface, borderRadius: 18, padding: 24, width: '100%', maxWidth: 500, maxHeight: '90vh', overflowY: 'auto' },
  label: { color: T.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6, display: 'block' },
  tag: { display: 'inline-block', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, marginRight: 4, marginBottom: 4, cursor: 'pointer' },
};

const EMPTY_COMERCIO = {
  nombre: '', categoria: 'Gastronomía', emoji: '🏪',
  direccion: '', tel: '', dias: [], activo: true,
  descuentoBlack: '', descuentoGold: '', planes: ['black', 'gold'],
};

export default function App() {
  const [screen, setScreen] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [comercios, setComerciosList] = useState([]);
  const [tab, setTab] = useState('comercios');
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(EMPTY_COMERCIO);
  const [members, setMembers] = useState([]);
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, u => {
      if (u) setScreen('app');
      else setScreen('login');
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (screen !== 'app') return;
    const u1 = onSnapshot(collection(db, 'comercios'), snap =>
      setComerciosList(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    const u2 = onSnapshot(collection(db, 'users'), snap =>
      setMembers(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    const u3 = onSnapshot(collection(db, 'transactions'), snap =>
      setTransactions(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    return () => { u1(); u2(); u3(); };
  }, [screen]);

  const login = async () => {
    setError(''); setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (e) {
      setError('Email o contraseña incorrectos');
    }
    setLoading(false);
  };

  const openNew = () => {
    setEditItem(null);
    setForm(EMPTY_COMERCIO);
    setShowForm(true);
  };

  const openEdit = (c) => {
    setEditItem(c);
    setForm({ ...c });
    setShowForm(true);
  };

  const saveComercio = async () => {
    if (!form.nombre.trim()) return;
    const data = {
      ...form,
      descuentoBlack: Number(form.descuentoBlack) || 0,
      descuentoGold: Number(form.descuentoGold) || 0,
      updatedAt: serverTimestamp(),
    };
    if (editItem) {
      await updateDoc(doc(db, 'comercios', editItem.id), data);
    } else {
      await addDoc(collection(db, 'comercios'), { ...data, createdAt: serverTimestamp() });
    }
    setShowForm(false);
  };

  const deleteComercio = async (id) => {
    if (window.confirm('¿Borrar este comercio?')) {
      await deleteDoc(doc(db, 'comercios', id));
    }
  };

  const toggleActivo = async (c) => {
    await updateDoc(doc(db, 'comercios', c.id), { activo: !c.activo });
  };

  const toggleDia = (dia) => {
    setForm(f => ({
      ...f,
      dias: f.dias.includes(dia) ? f.dias.filter(d => d !== dia) : [...f.dias, dia]
    }));
  };

  const togglePlan = (plan) => {
    setForm(f => ({
      ...f,
      planes: f.planes.includes(plan) ? f.planes.filter(p => p !== plan) : [...f.planes, plan]
    }));
  };

  const totalAhorro = transactions.reduce((s, t) => s + (t.saved || 0), 0);

  if (screen === 'login') return (
    <div style={styles.root}>
      <div style={styles.center}>
        <p style={{ fontSize: 42, fontWeight: 900, margin: 0 }}>CLUB<span style={{ color: T.primary }}>95.</span></p>
        <p style={{ color: T.muted, fontSize: 13, marginBottom: 40 }}>Panel de Administración</p>
        <input style={styles.input} placeholder='Email admin' value={email}
          onChange={e => setEmail(e.target.value)} type='email' />
        <input style={styles.input} placeholder='Contraseña' value={password}
          onChange={e => setPassword(e.target.value)} type='password' />
        {error && <p style={{ color: T.red, fontSize: 13, marginBottom: 12 }}>{error}</p>}
        <button style={{ ...styles.btn, width: '100%', padding: 14 }} onClick={login} disabled={loading}>
          {loading ? 'Ingresando...' : 'Acceder'}
        </button>
      </div>
    </div>
  );

  return (
    <div style={styles.root}>
      {/* Header */}
      <div style={styles.header}>
        <div>
          <p style={{ fontWeight: 900, fontSize: 18, margin: 0 }}>CLUB<span style={{ color: T.primary }}>95.</span> Admin</p>
          <p style={{ color: T.muted, fontSize: 11, margin: 0 }}>Panel de administración</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {[
            { id: 'comercios', label: '🏪 Comercios' },
            { id: 'miembros', label: '👥 Miembros' },
            { id: 'stats', label: '📊 Stats' },
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              ...styles.btn,
              backgroundColor: tab === t.id ? T.primary : T.surfaceAlt,
              color: tab === t.id ? '#fff' : T.muted,
            }}>{t.label}</button>
          ))}
        </div>
      </div>

      <div style={{ padding: 24 }}>

        {/* ── COMERCIOS ── */}
        {tab === 'comercios' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 22 }}>Comercios adheridos</h2>
                <p style={{ color: T.muted, fontSize: 13, margin: 0 }}>{comercios.length} comercios · {comercios.filter(c => c.activo).length} activos</p>
              </div>
              <button style={styles.btn} onClick={openNew}>+ Agregar</button>
            </div>

            {comercios.length === 0 && (
              <div style={{ ...styles.card, textAlign: 'center', padding: 40 }}>
                <p style={{ fontSize: 32 }}>🏪</p>
                <p style={{ color: T.muted, fontSize: 14 }}>No hay comercios todavía</p>
                <button style={{ ...styles.btn, marginTop: 12 }} onClick={openNew}>Agregar primer comercio</button>
              </div>
            )}

            {comercios.map(c => (
              <div key={c.id} style={{ ...styles.card, opacity: c.activo ? 1 : 0.5 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: T.surfaceAlt, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0 }}>
                    {c.emoji}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <p style={{ fontWeight: 700, fontSize: 15, margin: 0 }}>{c.nombre}</p>
                      <span style={{ fontSize: 11, color: T.muted, backgroundColor: T.surfaceAlt, padding: '2px 8px', borderRadius: 6 }}>{c.categoria}</span>
                      {!c.activo && <span style={{ fontSize: 11, color: T.red, backgroundColor: 'rgba(239,68,68,.1)', padding: '2px 8px', borderRadius: 6 }}>Inactivo</span>}
                    </div>
                    <div style={{ display: 'flex', gap: 12 }}>
                      <span style={{ color: T.muted, fontSize: 12 }}>⬛ {c.descuentoBlack}%</span>
                      <span style={{ color: T.gold, fontSize: 12 }}>🥇 {c.descuentoGold}%</span>
                      <span style={{ color: T.muted, fontSize: 12 }}>📅 {c.dias?.join(', ')}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button style={{ ...styles.btn, backgroundColor: c.activo ? T.green : T.surfaceAlt, padding: '6px 12px', fontSize: 11 }}
                      onClick={() => toggleActivo(c)}>
                      {c.activo ? '✓ Activo' : '○ Inactivo'}
                    </button>
                    <button style={{ ...styles.btn, backgroundColor: T.surfaceAlt, padding: '6px 12px', fontSize: 11 }}
                      onClick={() => openEdit(c)}>✏️</button>
                    <button style={{ ...styles.btnRed, padding: '6px 12px' }}
                      onClick={() => deleteComercio(c.id)}>🗑</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── MIEMBROS ── */}
        {tab === 'miembros' && (
          <div>
            <div style={{ marginBottom: 20 }}>
              <h2 style={{ margin: 0, fontSize: 22 }}>Miembros</h2>
              <p style={{ color: T.muted, fontSize: 13, margin: 0 }}>{members.length} registrados</p>
            </div>
            {members.map(m => (
              <div key={m.id} style={styles.card}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: T.primary, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 14, color: '#fff' }}>
                    {m.displayName?.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontWeight: 700, fontSize: 14, margin: 0 }}>{m.displayName}</p>
                    <p style={{ color: T.muted, fontSize: 12, margin: 0 }}>{m.email}</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{
                      fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20,
                      backgroundColor: m.plan === 'gold' ? 'rgba(212,160,23,.15)' : 'rgba(255,255,255,.08)',
                      color: m.plan === 'gold' ? T.gold : T.muted
                    }}>
                      {m.plan === 'gold' ? '🥇 Gold' : '⬛ Black'}
                    </span>
                    <p style={{ color: T.green, fontWeight: 700, fontSize: 13, margin: '4px 0 0' }}>
                      ${(m.totalSaved || 0).toLocaleString('es-AR')} ahorrado
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── STATS ── */}
        {tab === 'stats' && (
          <div>
            <h2 style={{ margin: '0 0 20px', fontSize: 22 }}>Estadísticas</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 24 }}>
              {[
                { label: 'Comercios activos', value: comercios.filter(c => c.activo).length, color: T.primary },
                { label: 'Miembros totales', value: members.length, color: T.blue },
                { label: 'Transacciones', value: transactions.length, color: T.green },
                { label: 'Ahorro generado', value: `$${totalAhorro.toLocaleString('es-AR')}`, color: T.gold },
              ].map((s, i) => (
                <div key={i} style={styles.card}>
                  <p style={{ color: T.muted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.8, margin: '0 0 6px' }}>{s.label}</p>
                  <p style={{ color: s.color, fontWeight: 900, fontSize: 28, margin: 0 }}>{s.value}</p>
                </div>
              ))}
            </div>

            <div style={styles.card}>
              <p style={{ fontWeight: 700, fontSize: 15, margin: '0 0 14px' }}>Últimas transacciones</p>
              {transactions.slice(0, 10).map(tx => (
                <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${T.border}` }}>
                  <div>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>{tx.userName || 'Cliente'}</p>
                    <p style={{ margin: 0, fontSize: 11, color: T.muted }}>{tx.merchantName} · {tx.discount}%</p>
                  </div>
                  <p style={{ color: T.green, fontWeight: 700, fontSize: 14, margin: 0 }}>-${tx.saved}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── MODAL COMERCIO ── */}
      {showForm && (
        <div style={styles.modal} onClick={() => setShowForm(false)}>
          <div style={styles.modalBox} onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 20px', fontSize: 18 }}>{editItem ? 'Editar' : 'Nuevo'} comercio</h3>

            <label style={styles.label}>Nombre</label>
            <input style={styles.input} placeholder='Ej: FitZone Gym' value={form.nombre}
              onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} />

            <label style={styles.label}>Emoji</label>
            <input style={styles.input} placeholder='Ej: 💪' value={form.emoji}
              onChange={e => setForm(f => ({ ...f, emoji: e.target.value }))} />

            <label style={styles.label}>Categoría</label>
            <select style={styles.input} value={form.categoria}
              onChange={e => setForm(f => ({ ...f, categoria: e.target.value }))}>
              {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>

            <label style={styles.label}>Dirección</label>
            <input style={styles.input} placeholder='Ej: Av. Siempre Viva 123' value={form.direccion}
              onChange={e => setForm(f => ({ ...f, direccion: e.target.value }))} />

            <label style={styles.label}>Teléfono</label>
            <input style={styles.input} placeholder='Ej: 2954-123456' value={form.tel}
              onChange={e => setForm(f => ({ ...f, tel: e.target.value }))} />

            <label style={styles.label}>Descuento Plan Black (%)</label>
            <input style={styles.input} placeholder='Ej: 20' value={form.descuentoBlack} type='number'
              onChange={e => setForm(f => ({ ...f, descuentoBlack: e.target.value }))} />

            <label style={styles.label}>Descuento Plan Gold (%)</label>
            <input style={styles.input} placeholder='Ej: 15 (0 = no aplica)' value={form.descuentoGold} type='number'
              onChange={e => setForm(f => ({ ...f, descuentoGold: e.target.value }))} />

            <label style={styles.label}>Días disponibles</label>
            <div style={{ marginBottom: 14 }}>
              {DIAS.map(dia => (
                <span key={dia} onClick={() => toggleDia(dia)} style={{
                  ...styles.tag,
                  backgroundColor: form.dias.includes(dia) ? T.primary : T.surfaceAlt,
                  color: form.dias.includes(dia) ? '#fff' : T.muted,
                }}>{dia}</span>
              ))}
            </div>

            <label style={styles.label}>Planes con acceso</label>
            <div style={{ marginBottom: 14 }}>
              {['black', 'gold'].map(plan => (
                <span key={plan} onClick={() => togglePlan(plan)} style={{
                  ...styles.tag,
                  backgroundColor: form.planes.includes(plan) ? (plan === 'gold' ? T.gold : '#333') : T.surfaceAlt,
                  color: form.planes.includes(plan) ? '#fff' : T.muted,
                }}>{plan === 'gold' ? '🥇 Gold' : '⬛ Black'}</span>
              ))}
            </div>

            <label style={styles.label}>Estado</label>
            <div style={{ marginBottom: 20 }}>
              <span onClick={() => setForm(f => ({ ...f, activo: true }))} style={{
                ...styles.tag,
                backgroundColor: form.activo ? T.green : T.surfaceAlt,
                color: form.activo ? '#fff' : T.muted,
              }}>✓ Activo</span>
              <span onClick={() => setForm(f => ({ ...f, activo: false }))} style={{
                ...styles.tag,
                backgroundColor: !form.activo ? T.red : T.surfaceAlt,
                color: !form.activo ? '#fff' : T.muted,
              }}>✗ Inactivo</span>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button style={{ ...styles.btnGhost, flex: 1 }} onClick={() => setShowForm(false)}>Cancelar</button>
              <button style={{ ...styles.btn, flex: 2 }} onClick={saveComercio}>
                {editItem ? 'Guardar cambios' : 'Agregar comercio'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}