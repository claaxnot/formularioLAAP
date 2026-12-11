import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';
import Navbar from '../components/Navbar';
import { formatNombre } from '../utils/formatters';
import * as XLSX from 'xlsx';
import {
  BarChart3,
  Users,
  BookOpen,
  FileSpreadsheet,
  Plus,
  Edit3,
  Trash2,
  Search,
  CheckCircle,
  Clock,
  ListOrdered,
  AlertTriangle,
  GraduationCap,
  Settings,
  Database,
  Upload,
  RefreshCw,
  UploadCloud,
  ShieldCheck,
  Mail,
  MailX,
  ChevronUp,
  ChevronDown
} from 'lucide-react';

const getStudentNivelDestino = (curso) => {
  if (!curso) return null;
  const c = curso.toLowerCase();
  if (c.includes('2°') || c.includes('2o') || c.includes('segundo')) {
    return '3M';
  }
  if (c.includes('3°') || c.includes('3o') || c.includes('tercero')) {
    return '4M';
  }
  return null;
};

export default function AdminDashboard() {
  const { profile, showToast, showConfirm } = useAuth();
  const [activeTab, setActiveTab] = useState('stats'); // 'stats', 'postulaciones', 'lista_espera', 'electivos_3m', 'electivos_4m', 'alumnos'
  const [eleccionesModalidad, setEleccionesModalidad] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // States for DB data
  const [students, setStudents] = useState([]);
  const [electives, setElectives] = useState([]);
  const [cupos, setCupos] = useState([]);
  const [postulaciones, setPostulaciones] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [temporaryReservations, setTemporaryReservations] = useState([]);
  const [horarios, setHorarios] = useState([]);
  const [areas, setAreas] = useState([]);
  const [activeProcess3M, setActiveProcess3M] = useState(null);
  const [activeProcess4M, setActiveProcess4M] = useState(null);
  const [lastUpdated, setLastUpdated] = useState('');
  const [statsFilter, setStatsFilter] = useState('all'); // 'all', '3M', '4M'
  const [waitlistFilter, setWaitlistFilter] = useState('all'); // 'all', o id_electivo
  const [waitlistLevelFilter, setWaitlistLevelFilter] = useState('all'); // 'all', '3M', '4M'
  const [waitlist4MSortMode, setWaitlist4MSortMode] = useState('inscripcion'); // 'inscripcion' | 'original'
  const [waitlistTableSearchQuery, setWaitlistTableSearchQuery] = useState('');
  const [postulacionesTableSearchQuery, setPostulacionesTableSearchQuery] = useState('');
  const [mantenimientoStudentSearch, setMantenimientoStudentSearch] = useState('');
  const [mantenimientoCursoFilter, setMantenimientoCursoFilter] = useState('all');
  const [mantenimientoEstadoFilter, setMantenimientoEstadoFilter] = useState('all');
  const [mantenimientoSelectedStudents, setMantenimientoSelectedStudents] = useState([]);
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newStudentData, setNewStudentData] = useState({ rut: '', nombre_completo: '', correo: '', curso_actual: '' });
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const [acuseRecibos, setAcuseRecibos] = useState([]);
  const [acuseFilter, setAcuseFilter] = useState('all'); // 'all', 'pending', 'confirmed'
  const [acuseSearchQuery, setAcuseSearchQuery] = useState('');

  // Search Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [rosterSearchQuery, setRosterSearchQuery] = useState('');
  const [rosterCursoFilter, setRosterCursoFilter] = useState('all');
  const [rosterHorario1Filter, setRosterHorario1Filter] = useState('all');
  const [rosterHorario2Filter, setRosterHorario2Filter] = useState('all');
  const [rosterHorario3Filter, setRosterHorario3Filter] = useState('all');

  // Edit Student Postulacion States
  const [editingPostulacion, setEditingPostulacion] = useState(null);
  const [newElectiveId, setNewElectiveId] = useState('');
  const [savingPostulacion, setSavingPostulacion] = useState(false);
  
  // Student Roster Edit Modal States
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

  // System maintenance states
  const [importSummary, setImportSummary] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetConfirmationText, setResetConfirmationText] = useState('');
  const [resetPreserveElectivos, setResetPreserveElectivos] = useState(true);
  const [resetTargetLevel, setResetTargetLevel] = useState('ALL');
  const [isResetting, setIsResetting] = useState(false);
  const [guardianEmailsEnabled, setGuardianEmailsEnabled] = useState(true);
  const [togglingGuardianEmails, setTogglingGuardianEmails] = useState(false);
  const [sortConfigElectivos, setSortConfigElectivos] = useState([]);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('create'); // 'create' or 'edit'

  // Modal de Asignación Lista de Espera
  const [showWaitlistModal, setShowWaitlistModal] = useState(false);
  const [waitlistAssignData, setWaitlistAssignData] = useState(null);
  const [isAssigningWaitlist, setIsAssigningWaitlist] = useState(false);

  // Modal Añadir Manualmente a Lista de Espera
  const [showManualWaitlistModal, setShowManualWaitlistModal] = useState(false);
  const [manualWaitlistStudent, setManualWaitlistStudent] = useState(null);
  const [manualWaitlistElectivo, setManualWaitlistElectivo] = useState('');
  const [isSubmittingManualWaitlist, setIsSubmittingManualWaitlist] = useState(false);
  const [waitlistSearchQuery, setWaitlistSearchQuery] = useState('');

  // Modal Inscripción Manual Completa
  const [showManualInscriptionModal, setShowManualInscriptionModal] = useState(false);
  const [manualInscriptionStudent, setManualInscriptionStudent] = useState(null);
  const [manualInscriptionModalidad, setManualInscriptionModalidad] = useState('');
  const [manualInscriptionElectivos, setManualInscriptionElectivos] = useState({});
  const [isSubmittingManualInscription, setIsSubmittingManualInscription] = useState(false);
  const [manualInscriptionSendEmail, setManualInscriptionSendEmail] = useState(true);

  const [currentElective, setCurrentElective] = useState({
    id: null,
    nombre: '',
    descripcion: '',
    docente: '',
    cupos_maximos: 15,
    horario_id: '',
    area_id: '',
    activo: true,
    activo: true,
    nivel_destino: '3M'
  });

  const formatChileanTime = (dateStr) => {
    if (!dateStr) return '—';
    const utcStr = (dateStr.endsWith('Z') || dateStr.includes('+')) ? dateStr : dateStr + 'Z';
    return new Date(utcStr).toLocaleString('es-CL', {
      timeZone: 'America/Santiago',
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  };

  const parseUtcMs = (dateStr) => {
    if (!dateStr) return Number.MAX_SAFE_INTEGER;
    const utcStr = (dateStr.endsWith('Z') || dateStr.includes('+')) ? dateStr : dateStr + 'Z';
    const ms = new Date(utcStr).getTime();
    return Number.isNaN(ms) ? Number.MAX_SAFE_INTEGER : ms;
  };

  // Obtiene la fecha/hora de inscripción más temprana de un estudiante en sus electivos (o null si aún no se inscribe)
  const getStudentInscriptionDate = (alumnoId) => {
    const stPosts = postulaciones.filter(p => p.alumno_id === alumnoId && p.created_at);
    if (stPosts.length === 0) return null;
    let earliest = stPosts[0].created_at;
    let earliestMs = parseUtcMs(earliest);
    for (let i = 1; i < stPosts.length; i++) {
      const ms = parseUtcMs(stPosts[i].created_at);
      if (ms < earliestMs) {
        earliestMs = ms;
        earliest = stPosts[i].created_at;
      }
    }
    return earliest;
  };

  // Ordena listas de espera aplicando la regla especial SOLO para 4° Medio (4M):
  // - 4M: manda la fecha de inscripción en electivos (más antiguo primero);
  //       si no tiene inscripción, queda al final ordenado por su horario de lista de espera.
  // - 3M: conserva intacto el orden original de lista de espera (w.created_at).
  // (En Supabase el campo lista_espera.created_at nunca se altera, sirviendo siempre como respaldo).
  const sortWaitlistItems = (items, useOriginalOrderFor4M = false) => {
    return [...items].sort((a, b) => {
      const elA = electives.find(e => e.id === a.electivo_id);
      const elB = electives.find(e => e.id === b.electivo_id);
      const is4MA = elA?.nivel_destino === '4M';
      const is4MB = elB?.nivel_destino === '4M';

      const getSortKey = (w, is4M) => {
        const wlMs = parseUtcMs(w.created_at);
        if (!is4M || useOriginalOrderFor4M) {
          return { group: 0, primaryMs: wlMs, tieMs: wlMs };
        }
        const postDate = getStudentInscriptionDate(w.alumno_id);
        if (postDate) {
          return { group: 0, primaryMs: parseUtcMs(postDate), tieMs: wlMs };
        }
        return { group: 1, primaryMs: wlMs, tieMs: wlMs };
      };

      const keyA = getSortKey(a, is4MA);
      const keyB = getSortKey(b, is4MB);

      if (keyA.group !== keyB.group) return keyA.group - keyB.group;
      if (keyA.primaryMs !== keyB.primaryMs) return keyA.primaryMs - keyB.primaryMs;
      return keyA.tieMs - keyB.tieMs;
    });
  };
  useEffect(() => {
    fetchAdminData(true);
  }, []);
  // REFRESH AUTOMÁTICO CADA 5 SEGUNDOS (REFETCH LIVIANO)
  useEffect(() => {
    const interval = setInterval(() => {
      fetchAdminData(false); // false indica que es un refetch silencioso de fondo sin spinner
    }, 5000);

    return () => clearInterval(interval);
  }, []); const fetchAdminData = async (showFullSpinner = true) => {
    if (showFullSpinner) {
      setLoading(true);
    }
    try {
      // 1. Cargar alumnos real
      const { data: stdData, error: stdErr } = await supabase
        .from('alumnos')
        .select('id, rut, nombre_completo, correo, curso_actual, activo, ya_postulo, estado_correo, correo_apoderado_1, correo_apoderado_2')
        .order('nombre_completo');
      if (stdErr) throw stdErr;

      // 2. Cargar electivos real con nivel_destino
      const { data: elData, error: elErr } = await supabase
        .from('electivos')
        .select('id, nombre, descripcion, docente, horario_id, area_id, cupos_maximos, activo, nivel_destino')
        .order('nombre');
      if (elErr) throw elErr;

      // 3. Cargar vista_electivos_cupos real
      const { data: cuposData, error: cuposErr } = await supabase
        .from('vista_electivos_cupos')
        .select('*');
      if (cuposErr) throw cuposErr;

      // 4. Cargar postulaciones real
      const { data: postData, error: postErr } = await supabase
        .from('postulaciones')
        .select('id, alumno_id, electivo_id, horario_id, created_at')
        .order('created_at', { ascending: false });
      if (postErr) throw postErr;

      // 5. Cargar lista_espera real
      const { data: wlData, error: wlErr } = await supabase
        .from('lista_espera')
        .select('id, alumno_id, electivo_id, created_at')
        .order('created_at', { ascending: true });
      if (wlErr) throw wlErr;

      // 6. Cargar horarios real
      const { data: horData, error: horErr } = await supabase
        .from('horarios')
        .select('id, nombre, color, orden')
        .order('orden');
      if (horErr) throw horErr;

      // 7. Cargar areas real
      const { data: areaData, error: areaErr } = await supabase
        .from('areas')
        .select('id, nombre, codigo, color')
        .order('nombre');
      if (areaErr) throw areaErr;

      // 8. Cargar proceso activo real
      const { data: procData, error: procErr } = await supabase
        .from('procesos')
        .select('*');
      if (procErr) {
        console.error("Error al consultar procesos:", procErr);
      } else {
        const proc3M = procData?.find(p => p.nivel_destino === '3M' && p.activo === true) || procData?.find(p => p.nivel_destino === '3M') || null;
        const proc4M = procData?.find(p => p.nivel_destino === '4M' && p.activo === true) || procData?.find(p => p.nivel_destino === '4M') || null;
        setActiveProcess3M(proc3M);
        setActiveProcess4M(proc4M);

        if (procData && procData.length > 0) {
          const apoderadosActivos = procData.every(p => p.correos_apoderados_activos !== false);
          setGuardianEmailsEnabled(apoderadosActivos);
        }
      }

      // 8.5. Cargar reservas temporales activas vigentes desde Supabase
      const { data: tempResData, error: tempResErr } = await supabase
        .from('reservas_temporales')
        .select('*')
        .gt('expires_at', new Date().toISOString());

      if (!tempResErr && tempResData) {
        setTemporaryReservations(tempResData);
      } else if (tempResErr) {
        console.error("Error al obtener reservas temporales:", tempResErr);
      }

      setStudents(stdData || []);
      setElectives(elData || []);
      setCupos(cuposData || []);
      setPostulaciones(postData || []);
      setWaitlist(wlData || []);
      setHorarios(horData || []);
      setAreas(areaData || []);

      // 8.8. Cargar acuses de recibo de apoderados
      try {
        const { data: acData, error: acErr } = await supabase
          .from('acuse_recibo_apoderados')
          .select('*')
          .order('created_at', { ascending: false });
        if (!acErr && acData) {
          setAcuseRecibos(acData);
        } else if (acErr) {
          console.warn("Error al cargar acuse_recibo_apoderados:", acErr);
        }
      } catch (err) {
        console.warn("Excepción al cargar acuse_recibo_apoderados:", err);
      }

      // 9. Cargar elecciones_modalidad real (o fallback local)
      let modData = [];
      try {
        const { data, error } = await supabase
          .from('elecciones_modalidad')
          .select('*');
        if (!error && data) {
          modData = data;
        } else if (error && error.code !== 'PGRST116') {
          console.warn("Fallo query a elecciones_modalidad, se usará fallback local:", error);
        }
      } catch (err) {
        console.warn("Excepción al consultar elecciones_modalidad, usando fallback:", err);
      }

      if (modData.length === 0) {
        // Fallback local: recuperar del localStorage para los estudiantes cargados
        const fallbackList = [];
        (stdData || []).forEach(st => {
          const cached = localStorage.getItem(`modalidad_${st.id}`);
          if (cached) {
            fallbackList.push({
              alumno_id: st.id,
              modalidad: cached,
              created_at: new Date().toISOString()
            });
          }
        });
        modData = fallbackList;
      }
      setEleccionesModalidad(modData);

      // Registrar hora exacta de última actualización
      const now = new Date();
      const timeString = now.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastUpdated(timeString);

    } catch (err) {
      console.error("Error al cargar datos administrativos:", err);
      setErrorMsg("Error de conexión: No se pudieron sincronizar los datos reales de Supabase: " + err.message);
    } finally {
      setLoading(false);
    }
  };
  // Abrir postulaciones por nivel (3M / 4M)
  const handleOpenProcess = async (nivelDestino) => {
    const activeProcess = nivelDestino === '3M' ? activeProcess3M : activeProcess4M;
    const label = nivelDestino === '3M' ? '3° Medio' : '4° Medio';
    console.log(`handleOpenProcess para ${nivelDestino} llamado. Proceso actual:`, activeProcess);
    try {
      if (activeProcess) {
        console.log("Abriendo proceso existente con ID:", activeProcess.id);
        const { data, error } = await supabase
          .from('procesos')
          .update({ activo: true })
          .eq('id', activeProcess.id)
          .select();

        if (error) throw error;
        showToast(`Proceso de postulaciones para ${label} abierto correctamente.`, 'success');
      } else {
        console.log(`Creando y abriendo nuevo proceso Toma de Electivos ${label}...`);
        const { data, error } = await supabase
          .from('procesos')
          .insert({
            nombre: `Toma de Electivos ${label} 2026`,
            activo: true,
            nivel_destino: nivelDestino
          })
          .select();

        if (error) throw error;
        showToast(`Proceso 'Toma de Electivos ${label} 2026' creado y abierto correctamente.`, 'success');
      }
      await fetchAdminData(false);
    } catch (err) {
      console.error(`Error en handleOpenProcess (${nivelDestino}):`, err);
      showToast("Error al abrir proceso: " + err.message, 'error');
    }
  };

  // Lookup Helpers for Client-Side Crossing
  const handleCloseProcess = async (nivelDestino) => {
    const activeProcess = nivelDestino === '3M' ? activeProcess3M : activeProcess4M;
    const label = nivelDestino === '3M' ? '3° Medio' : '4° Medio';
    console.log(`handleCloseProcess para ${nivelDestino} called. Proceso actual:`, activeProcess);
    if (!activeProcess) {
      console.log(`No hay proceso definido para cerrar en ${nivelDestino}.`);
      return;
    }

    showConfirm(
      `¿Seguro que deseas cerrar el proceso de selección de electivos de ${label}? Los estudiantes ya no podrán realizar postulaciones para este nivel.`,
      async () => {
        try {
          console.log("Cerrando proceso en Supabase para ID:", activeProcess.id);
          const { data, error } = await supabase
            .from('procesos')
            .update({ activo: false })
            .eq('id', activeProcess.id)
            .select();

          console.log("Respuesta de Supabase update (Cerrar):", { data, error });

          if (!error && (!data || data.length === 0)) {
            console.warn("La actualización por ID no devolvió filas. Ejecutando actualización global de seguridad...");
            const { error: globalErr } = await supabase
              .from('procesos')
              .update({ activo: false })
              .eq('activo', true)
              .eq('nivel_destino', nivelDestino);
            if (globalErr) throw globalErr;
          } else if (error) {
            throw error;
          }

          showToast(`Proceso de postulaciones para ${label} cerrado correctamente.`, 'success');
          await fetchAdminData(false);
        } catch (err) {
          console.error(`Error en handleCloseProcess (${nivelDestino}):`, err);
          showToast("Error al cerrar proceso: " + err.message, 'error');
        }
      }
    );
  };

  // Alternar activación de correos hacia los apoderados (Manteniendo activo el de los alumnos)
  const handleToggleGuardianEmails = async () => {
    const newStatus = !guardianEmailsEnabled;
    setTogglingGuardianEmails(true);
    setGuardianEmailsEnabled(newStatus); // Actualización de estado inmediata en la UI

    try {
      // Actualizar todos los registros de la tabla 'procesos'
      const { data, error } = await supabase
        .from('procesos')
        .update({ correos_apoderados_activos: newStatus })
        .neq('id', '00000000-0000-0000-0000-000000000000')
        .select();

      if (error) {
        console.error("Error al actualizar correos_apoderados_activos:", error);
        showToast("Error al actualizar estado en Supabase: " + error.message, 'error');
        setGuardianEmailsEnabled(!newStatus); // Revertir en caso de error
      } else {
        showToast(
          newStatus
            ? "Correos a apoderados HABILITADOS correctamente."
            : "Correos a apoderados DESHABILITADOS (Modo Pruebas activado).",
          newStatus ? 'success' : 'info'
        );
        await fetchAdminData(false);
      }
    } catch (err) {
      console.error("Excepción al alternar correos a apoderados:", err);
      showToast("Error de conexión: " + err.message, 'error');
      setGuardianEmailsEnabled(!newStatus);
    } finally {
      setTogglingGuardianEmails(false);
    }
  };
  // Lookup Helpers for Client-Side Crossing
  const getAlumnoName = (alumnoId) => {
    const student = students.find(s => s.id === alumnoId);
    return student ? formatNombre(student.nombre_completo) : 'Desconocido';
  };
  const getAlumnoEmail = (alumnoId) => {
    const student = students.find(s => s.id === alumnoId);
    return student ? student.correo : 'Sin Correo';
  };

  const getAlumnoCurso = (alumnoId) => {
    const student = students.find(s => s.id === alumnoId);
    return student ? student.curso_actual : '—';
  };

  const getAlumnoRut = (alumnoId) => {
    const student = students.find(s => s.id === alumnoId);
    return student ? student.rut : '—';
  };

  const handleSortElectivos = (key) => {
    setSortConfigElectivos(prev => {
      const existingIndex = prev.findIndex(item => item.key === key);
      let newConfig = [...prev];
      
      if (existingIndex === 0) {
        newConfig[0] = { key, direction: newConfig[0].direction === 'asc' ? 'desc' : 'asc' };
      } else if (existingIndex > 0) {
        newConfig.splice(existingIndex, 1);
        newConfig.unshift({ key, direction: 'asc' });
      } else {
        newConfig.unshift({ key, direction: 'asc' });
      }
      
      return newConfig.slice(0, 2); // Limitar a doble ordenamiento
    });
  };

  const getSortedElectives = (electivesList) => {
    if (sortConfigElectivos.length === 0) return electivesList;
    return [...electivesList].sort((a, b) => {
      for (const config of sortConfigElectivos) {
        let aVal = a[config.key];
        let bVal = b[config.key];
        
        if (config.key === 'horario') {
          aVal = getScheduleName(a.horario_id) || '';
          bVal = getScheduleName(b.horario_id) || '';
        } else if (config.key === 'area') {
          aVal = getAreaCode(a.area_id) || '';
          bVal = getAreaCode(b.area_id) || '';
        } else if (config.key === 'inscritos') {
          const cupoA = cupos.find(c => c.electivo_id === a.id || c.id === a.id) || {};
          const cupoB = cupos.find(c => c.electivo_id === b.id || c.id === b.id) || {};
          aVal = cupoA.cupos_ocupados || 0;
          bVal = cupoB.cupos_ocupados || 0;
        } else if (config.key === 'vacantes') {
          const cupoA = cupos.find(c => c.electivo_id === a.id || c.id === a.id) || {};
          const cupoB = cupos.find(c => c.electivo_id === b.id || c.id === b.id) || {};
          aVal = cupoA.cupos_disponibles !== undefined ? cupoA.cupos_disponibles : a.cupos_maximos;
          bVal = cupoB.cupos_disponibles !== undefined ? cupoB.cupos_disponibles : b.cupos_maximos;
        } else if (config.key === 'nombre') {
          aVal = aVal || '';
          bVal = bVal || '';
        } else if (config.key === 'docente') {
          aVal = aVal || 'Docente UTP';
          bVal = bVal || 'Docente UTP';
        } else if (config.key === 'cupos_maximos') {
          aVal = aVal || 0;
          bVal = bVal || 0;
        }

        let result = 0;
        if (typeof aVal === 'string' && typeof bVal === 'string') {
          const compareResult = aVal.localeCompare(bVal);
          if (compareResult !== 0) result = config.direction === 'asc' ? compareResult : -compareResult;
        } else {
          if (aVal < bVal) result = config.direction === 'asc' ? -1 : 1;
          else if (aVal > bVal) result = config.direction === 'asc' ? 1 : -1;
        }
        
        if (result !== 0) return result;
      }
      return 0; // Si hay empate en todos los niveles, mantener orden original
    });
  };

  const renderSortIcon = (key) => {
    const sortItem = sortConfigElectivos.find(item => item.key === key);
    if (!sortItem) return null;
    
    const isPrimary = sortConfigElectivos[0]?.key === key;
    const badge = (sortConfigElectivos.length > 1 && !isPrimary) 
      ? <small style={{fontSize: '9px', marginLeft: '2px', opacity: 0.7}}>2</small> 
      : null;
      
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', marginLeft: '4px', verticalAlign: 'middle' }}>
        {sortItem.direction === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        {badge}
      </span>
    );
  };

  // Abrir Modal para editar una asignación de electivo individual
  const handleOpenEditPostulacionModal = (postItem) => {
    setEditingPostulacion(postItem);
    setNewElectiveId(postItem.electivo_id);
  };

  // Guardar la edición de una asignación de electivo en Supabase
  const handleSavePostulacionEdit = async (e) => {
    e.preventDefault();
    if (!newElectiveId || !editingPostulacion) return;
    setSavingPostulacion(true);
    try {
      const { data, error } = await supabase
        .from('postulaciones')
        .update({ electivo_id: newElectiveId })
        .eq('id', editingPostulacion.id)
        .select();

      if (error) throw error;

      if (!data || data.length === 0) {
        throw new Error("No tienes permisos suficientes en Supabase (Políticas RLS) para actualizar esta postulación. Por favor ejecuta el script de políticas de actualización (UPDATE) en tu editor de SQL en Supabase.");
      }

      showToast("Asignación de electivo actualizada con éxito.", 'success');
      setEditingPostulacion(null);
      await fetchAdminData(false);
    } catch (err) {
      showToast("Error al actualizar la postulación: " + err.message, 'error');
    } finally {
      setSavingPostulacion(false);
    }
  };

  const getElectiveName = (electiveId) => {
    const el = electives.find(e => e.id === electiveId);
    return el ? el.nombre : 'Desconocido';
  };

  const getScheduleName = (horarioId) => {
    const hor = horarios.find(h => h.id === horarioId || String(h.id) === String(horarioId));
    return hor ? hor.nombre : `Horario ${horarioId}`;
  };

  const getAreaCode = (areaId) => {
    const ar = areas.find(a => a.id === areaId || String(a.id) === String(areaId));
    return ar ? ar.codigo : areaId;
  };

  // Guardar creación o edición de electivo directamente en Supabase
  const handleSaveElective = async (e) => {
    e.preventDefault();
    try {
      const dbPayload = {
        nombre: currentElective.nombre,
        descripcion: currentElective.descripcion,
        docente: currentElective.docente,
        cupos_maximos: parseInt(currentElective.cupos_maximos, 10),
        horario_id: currentElective.horario_id,
        area_id: currentElective.area_id,
        activo: currentElective.activo,
        nivel_destino: currentElective.nivel_destino || '3M'
      };
      if (modalType === 'create') {
        const { error } = await supabase.from('electivos').insert(dbPayload);
        if (error) throw error;
        showToast("Electivo creado exitosamente.", 'success');
      } else {
        const { error } = await supabase.from('electivos').update(dbPayload).eq('id', currentElective.id);
        if (error) throw error;
        showToast("Electivo actualizado exitosamente.", 'success');
      }

      await fetchAdminData(false);
      setShowModal(false);
    } catch (err) {
      showToast("Error al guardar electivo: " + err.message, 'error');
    }
  };


  // Eliminar Electivo real
  const handleDeleteElective = async (id) => {
    showConfirm(
      "¿Seguro que deseas eliminar este electivo? Esto podría romper referencias si ya hay postulados.",
      async () => {
        try {
          const { error } = await supabase.from('electivos').delete().eq('id', id);
          if (error) throw error;
          showToast("Electivo eliminado.", 'success');
          await fetchAdminData(false);
        } catch (err) {
          showToast("Error al eliminar: " + err.message, 'error');
        }
      }
    );
  };
  const handleManualInscriptionSubmit = async () => {
    try {
      setIsSubmittingManualInscription(true);
      const student = manualInscriptionStudent;
      const modalidad = manualInscriptionModalidad;

      if (!modalidad) {
        throw new Error("Debe seleccionar una modalidad.");
      }

      const nivelDestino = getStudentNivelDestino(student.curso_actual);
      if (!nivelDestino) throw new Error("Curso actual inválido.");

      const isCH = modalidad === 'cientifico_humanista';
      const availableHorarios = horarios.filter(h =>
        electives.some(e => e.nivel_destino === nivelDestino && String(e.horario_id) === String(h.id) && e.activo)
      );

      if (isCH) {
        const selectedCount = Object.values(manualInscriptionElectivos).filter(v => v).length;
        if (selectedCount !== availableHorarios.length) {
          throw new Error("Debe seleccionar un electivo para cada bloque de horario disponible.");
        }
      }

      // 1. Guardar Modalidad
      const { error: modErr } = await supabase.from('elecciones_modalidad').insert({
        alumno_id: student.id,
        modalidad: modalidad
      });
      if (modErr) throw modErr;

      // 2. Guardar Postulaciones si es CH
      let electivesPayload = [];
      if (isCH) {
        const postsToInsert = Object.entries(manualInscriptionElectivos).map(([horarioId, electivoId]) => ({
          alumno_id: student.id,
          electivo_id: electivoId,
          horario_id: horarioId
        }));
        
        const { error: postErr } = await supabase.from('postulaciones').insert(postsToInsert);
        if (postErr) throw postErr;

        electivesPayload = postsToInsert.map(p => {
          const el = electives.find(e => e.id === p.electivo_id);
          const hor = horarios.find(h => h.id === p.horario_id);
          const area = areas.find(a => el && a.id === el.area_id);
          return {
            nombre: el ? el.nombre : 'Desconocido',
            horario_nombre: hor ? hor.nombre : 'Desconocido',
            area_codigo: area ? area.codigo : 'Desconocido'
          };
        });
      }

      // 3. Update ya_postulo
      let emailStatus = 'no_enviado';
      if (manualInscriptionSendEmail) emailStatus = 'pendiente';

      const { error: updErr } = await supabase.from('alumnos').update({
        ya_postulo: true,
        estado_correo: emailStatus
      }).eq('id', student.id);
      
      if (updErr) throw updErr;

      // 4. Send Email if requested
      if (manualInscriptionSendEmail) {
        const payload = {
          alumno_id: student.id,
          email: student.correo,
          nombre_completo: student.nombre_completo,
          rut: student.rut,
          curso_actual: student.curso_actual,
          nivel_destino: nivelDestino,
          modalidad: modalidad,
          correo_apoderado_1: student.correo_apoderado_1,
          correo_apoderado_2: student.correo_apoderado_2,
          electivos: electivesPayload
        };
        const { data, error } = await supabase.functions.invoke('send-confirmation-email', { body: payload });
        if (error || (data && !data.success)) {
          showToast("Inscripción guardada, pero el correo falló: " + (error?.message || data?.error), "warning");
          await supabase.from('alumnos').update({ estado_correo: 'error' }).eq('id', student.id);
        } else {
          await supabase.from('alumnos').update({ estado_correo: 'enviado' }).eq('id', student.id);
        }
      }

      showToast("Inscripción manual realizada con éxito.", "success");
      setShowManualInscriptionModal(false);
      fetchAdminData();

    } catch (e) {
      showToast("Error al inscribir: " + e.message, "error");
    } finally {
      setIsSubmittingManualInscription(false);
    }
  };

  const handleReenviarCorreo = async (st) => {
    try {
      showToast(`Reenviando correo a ${st.nombre_completo}...`, 'info');
      
      // 1. Obtener modalidad
      const isTP = eleccionesModalidad.some(m => m.alumno_id === st.id && m.modalidad === 'tecnico_profesional_gastronomia');
      const isCH = eleccionesModalidad.some(m => m.alumno_id === st.id && m.modalidad === 'cientifico_humanista');
      
      const modalidad = isTP ? 'tecnico_profesional_gastronomia' : (isCH ? 'cientifico_humanista' : null);
      if (!modalidad) throw new Error("Modalidad no declarada (el estudiante no ha finalizado su proceso).");

      // 2. Obtener electivos
      const stPosts = postulaciones.filter(p => p.alumno_id === st.id);
      const electivesPayload = stPosts.map(p => {
        const el = electives.find(e => e.id === p.electivo_id);
        const hor = horarios.find(h => h.id === p.horario_id);
        const area = areas.find(a => el && a.id === el.area_id);
        return {
          nombre: el ? el.nombre : 'Desconocido',
          horario_nombre: hor ? hor.nombre : 'Desconocido',
          area_codigo: area ? area.codigo : 'Desconocido'
        };
      });

      // 3. Preparar Payload y enviar via edge function
      const payload = {
        alumno_id: st.id,
        email: st.correo,
        nombre_completo: st.nombre_completo,
        rut: st.rut,
        curso_actual: st.curso_actual,
        nivel_destino: (st.curso_actual && st.curso_actual.startsWith('2')) ? '3M' : '4M',
        modalidad: modalidad,
        correo_apoderado_1: st.correo_apoderado_1,
        correo_apoderado_2: st.correo_apoderado_2,
        electivos: electivesPayload
      };
      
      const { data, error } = await supabase.functions.invoke('send-confirmation-email', {
        body: payload
      });

      if (error || (data && !data.success)) {
        let errorMsg = error?.message || data?.error || 'Error desconocido al reenviar.';
        
        // Extraer mensaje real de Edge Function desde el response body si existe
        if (error && error.context) {
          try {
            const bodyText = await error.context.text();
            const bodyJson = JSON.parse(bodyText);
            errorMsg = bodyJson.error || errorMsg;
            if (bodyJson.details) errorMsg += ` - Detalle: ${bodyJson.details}`;
          } catch (e) {
            // ignorar si no se puede parsear
          }
        }
        
        console.error("Detalle del error de reenvío en Edge Function:", errorMsg);
        throw new Error(errorMsg);
      }

      await supabase.from('alumnos').update({ estado_correo: 'enviado' }).eq('id', st.id);
      fetchAdminData();
      showToast("Correo reenviado exitosamente", "success");
    } catch (e) {
      console.error("Error completo al reenviar correo desde admin:", e);
      showToast(`Falló el reenvío: ${e.message}`, "error");
    }
  };

  const handleReenviarCorreosMasivos = async () => {
    const alumnosConError = students.filter(st => st.estado_correo === 'error' && st.ya_postulo);
    if (alumnosConError.length === 0) {
      showToast("No hay correos con estado 'error' para reenviar.", "info");
      return;
    }

    if (!window.confirm(`¿Estás seguro de intentar reenviar el comprobante a ${alumnosConError.length} estudiante(s) con error?`)) {
      return;
    }

    showToast(`Iniciando reenvío masivo a ${alumnosConError.length} estudiantes...`, "info");
    let exitosos = 0;
    let fallidos = 0;

    for (const st of alumnosConError) {
      try {
        const isTP = eleccionesModalidad.some(m => m.alumno_id === st.id && m.modalidad === 'tecnico_profesional_gastronomia');
        const isCH = eleccionesModalidad.some(m => m.alumno_id === st.id && m.modalidad === 'cientifico_humanista');
        
        const modalidad = isTP ? 'tecnico_profesional_gastronomia' : (isCH ? 'cientifico_humanista' : null);
        if (!modalidad) throw new Error("Modalidad no declarada");

        const stPosts = postulaciones.filter(p => p.alumno_id === st.id);
        const electivesPayload = stPosts.map(p => {
          const el = electives.find(e => e.id === p.electivo_id);
          const hor = horarios.find(h => h.id === p.horario_id);
          const area = areas.find(a => el && a.id === el.area_id);
          return {
            nombre: el ? el.nombre : 'Desconocido',
            horario_nombre: hor ? hor.nombre : 'Desconocido',
            area_codigo: area ? area.codigo : 'Desconocido'
          };
        });

        const payload = {
          alumno_id: st.id,
          email: st.correo,
          nombre_completo: st.nombre_completo,
          rut: st.rut,
          curso_actual: st.curso_actual,
          nivel_destino: (st.curso_actual && st.curso_actual.startsWith('2')) ? '3M' : '4M',
          modalidad: modalidad,
          correo_apoderado_1: st.correo_apoderado_1,
          correo_apoderado_2: st.correo_apoderado_2,
          electivos: electivesPayload
        };
        
        const { data, error } = await supabase.functions.invoke('send-confirmation-email', {
          body: payload
        });

        if (error || (data && !data.success)) {
          throw new Error("Edge Function Error");
        }

        await supabase.from('alumnos').update({ estado_correo: 'enviado' }).eq('id', st.id);
        exitosos++;
      } catch (e) {
        console.error(`Error masivo a ${st.nombre_completo}:`, e);
        fallidos++;
      }
    }

    fetchAdminData();
    showToast(`Reenvío completado: ${exitosos} correctos, ${fallidos} fallidos.`, exitosos > 0 ? "success" : "error");
  };

  // Eliminar Postulación (Admin Override real - libera todos los cupos del alumno para permitirle postular de nuevo)
  const handleDeletePostulacion = async (postItem) => {
    const studentName = getAlumnoName(postItem.alumno_id);
    showConfirm(
      `¿Liberar completamente la selección de electivos y modalidad del alumno ${studentName}? Esto eliminará sus postulaciones, liberará sus cupos y borrará su modalidad elegida para que pueda iniciar de nuevo en el portal.`,
      async () => {
        try {
          // 1. Borrar postulaciones
          const { error: postErr } = await supabase.from('postulaciones').delete().eq('alumno_id', postItem.alumno_id);
          if (postErr) throw postErr;

          // 2. Borrar elecciones_modalidad
          const { data: modData, error: modErr } = await supabase
            .from('elecciones_modalidad')
            .delete()
            .eq('alumno_id', postItem.alumno_id)
            .select();
          if (modErr && modErr.code !== 'PGRST116') throw modErr;

          // 2.5. Borrar acuse_recibo_apoderados (tokens de apoderados)
          const { error: acuseErr } = await supabase
            .from('acuse_recibo_apoderados')
            .delete()
            .eq('alumno_id', postItem.alumno_id);
          if (acuseErr) {
            console.warn("Fallo al borrar acuse_recibo_apoderados:", acuseErr);
          }

          // 3. Resetear ya_postulo y estado_correo en la tabla alumnos
          const { data: alumData, error: alumErr } = await supabase
            .from('alumnos')
            .update({ ya_postulo: false, estado_correo: 'pendiente' })
            .eq('id', postItem.alumno_id)
            .select();
          
          if (alumErr) throw alumErr;

          // Si el update se completó pero afectó 0 filas, indica que una política RLS lo está bloqueando silenciosamente
          if (!alumData || alumData.length === 0) {
            throw new Error("El sistema no tiene permisos suficientes para actualizar la tabla 'alumnos' (RLS en Supabase bloqueó la consulta silenciosamente).");
          }

          // 4. Borrar del localStorage local
          localStorage.removeItem(`modalidad_${postItem.alumno_id}`);

          showToast(`Selección y modalidad de ${studentName} reiniciadas correctamente.`, 'success');
          await fetchAdminData(false);
        } catch (err) {
          showToast("Error al liberar estudiante: " + err.message, 'error');
        }
      }
    );
  };

  // Reiniciar selección desde el Roster General de alumnos
  const handleResetStudentSelections = async (student) => {
    const formattedName = formatNombre(student.nombre_completo);
    showConfirm(
      `¿Seguro que deseas reiniciar completamente el proceso de ${formattedName}? Esto eliminará sus postulaciones de electivos y borrará su modalidad declarada (TP / CH) para que pueda iniciar desde cero.`,
      async () => {
        try {
          // 1. Borrar postulaciones
          const { error: postErr } = await supabase.from('postulaciones').delete().eq('alumno_id', student.id);
          if (postErr) throw postErr;

          // 2. Borrar elecciones_modalidad
          const { data: modData, error: modErr } = await supabase
            .from('elecciones_modalidad')
            .delete()
            .eq('alumno_id', student.id)
            .select();
          if (modErr && modErr.code !== 'PGRST116') throw modErr;

          // 2.5. Borrar acuse_recibo_apoderados (tokens de apoderados)
          const { error: acuseErr } = await supabase
            .from('acuse_recibo_apoderados')
            .delete()
            .eq('alumno_id', student.id);
          if (acuseErr) {
            console.warn("Fallo al borrar acuse_recibo_apoderados:", acuseErr);
          }

          // 3. Resetear ya_postulo y estado_correo en la tabla alumnos
          const { data: alumData, error: alumErr } = await supabase
            .from('alumnos')
            .update({ ya_postulo: false, estado_correo: 'pendiente' })
            .eq('id', student.id)
            .select();
          
          if (alumErr) throw alumErr;

          // Si el update se completó pero afectó 0 filas, indica que una política RLS lo está bloqueando silenciosamente
          if (!alumData || alumData.length === 0) {
            throw new Error("El sistema no tiene permisos suficientes para actualizar la tabla 'alumnos' (RLS en Supabase bloqueó la consulta silenciosamente).");
          }

          // 4. Borrar del localStorage local
          localStorage.removeItem(`modalidad_${student.id}`);

          showToast(`Proceso y modalidad de ${formattedName} reiniciados con éxito.`, 'success');
          await fetchAdminData(false);
        } catch (err) {
          showToast("Error al reiniciar estudiante: " + err.message, 'error');
        }
      }
    );
  };


  // Abrir Modal para crear
  const openCreateModal = (defaultNivel = '3M') => {
    setModalType('create');
    setCurrentElective({
      id: null,
      nombre: '',
      descripcion: '',
      docente: '',
      cupos_maximos: 35,
      horario_id: horarios && horarios.length > 0 ? horarios[0].id : '1',
      area_id: areas && areas.length > 0 ? areas[0].id : 'A',
      activo: true,
      nivel_destino: defaultNivel
    });
    setShowModal(true);
  };

  // Abrir Modal para editar
  const openEditModal = (el) => {
    setModalType('edit');
    setCurrentElective({
      id: el.id,
      nombre: el.nombre ?? "",
      descripcion: el.descripcion ?? "",
      docente: el.docente ?? "",
      cupos_maximos: el.cupos_maximos ?? 35,
      horario_id: el.horario_id ?? "",
      area_id: el.area_id ?? "",
      activo: el.activo ?? true,
      nivel_destino: el.nivel_destino ?? "3M"
    });
    setShowModal(true);
  };

  const handleAssignWaitlist = async () => {
    if (!waitlistAssignData) return;
    setIsAssigningWaitlist(true);
    try {
      const { data, error } = await supabase.rpc('asignar_cupo_lista_espera', {
        p_espera_id: waitlistAssignData.waitlist_id,
        p_alumno_id: waitlistAssignData.alumno_id,
        p_nuevo_electivo_id: waitlistAssignData.nuevo_electivo_id,
        p_horario_id: waitlistAssignData.horario_id
      });
      if (error) throw error;
      if (data && !data.success) throw new Error(data.message);
      
      showToast("Cupo reasignado (sobrecupo aplicado) correctamente.", "success");
      setShowWaitlistModal(false);
      await fetchAdminData(false);
    } catch (err) {
      alert("Error al asignar cupo: " + err.message);
    } finally {
      setIsAssigningWaitlist(false);
    }
  };

  const handleAddManualWaitlist = async (e) => {
    e.preventDefault();
    if (!manualWaitlistElectivo || !manualWaitlistStudent) return;
    
    setIsSubmittingManualWaitlist(true);
    try {
      // Verificar si ya está en esta lista de espera
      const yaEnEspera = waitlist.find(w => w.alumno_id === manualWaitlistStudent.id && String(w.electivo_id) === String(manualWaitlistElectivo));
      if (yaEnEspera) {
        alert("El estudiante ya se encuentra en la lista de espera de este electivo.");
        setIsSubmittingManualWaitlist(false);
        return;
      }
      
      const { error } = await supabase.from('lista_espera').insert([
        { alumno_id: manualWaitlistStudent.id, electivo_id: manualWaitlistElectivo }
      ]);
      
      if (error) throw error;
      
      showToast("Estudiante añadido a la lista de espera correctamente", "success");
      setShowManualWaitlistModal(false);
      setManualWaitlistStudent(null);
      setManualWaitlistElectivo('');
      fetchAdminData(false);
    } catch (err) {
      console.error(err);
      alert("Error al añadir a lista de espera: " + err.message);
    } finally {
      setIsSubmittingManualWaitlist(false);
    }
  };

  // Exportar respaldo completo de Listas de Espera 4° Medio (Orden por Inscripción vs Orden Original de Espera)
  const handleExportWaitlist4MBackup = () => {
    try {
      const wl4M = waitlist.filter(w => {
        const el = electives.find(e => e.id === w.electivo_id);
        return el?.nivel_destino === '4M';
      });

      if (wl4M.length === 0) {
        showToast("No hay registros de lista de espera para 4° Medio.", "info");
        return;
      }

      const wb = XLSX.utils.book_new();

      // Agrupar por asignatura 4M para calcular posiciones exactas por electivo
      const electives4M = electives
        .filter(e => e.nivel_destino === '4M' && wl4M.some(w => w.electivo_id === e.id))
        .sort((a, b) => {
          const hA = horarios.find(h => String(h.id) === String(a.horario_id))?.orden || 0;
          const hB = horarios.find(h => String(h.id) === String(b.horario_id))?.orden || 0;
          if (hA !== hB) return hA - hB;
          return a.nombre.localeCompare(b.nombre);
        });

      const compRows = [
        [
          "Asignatura (4° Medio)",
          "Horario",
          "Pos. Nueva (Por Inscripción)",
          "Pos. Original (Lista Espera)",
          "RUT",
          "Estudiante",
          "Curso Actual",
          "Correo",
          "Estado Inscripción",
          "Fecha Inscripción Electivos",
          "Fecha Original Lista Espera (Respaldo)"
        ]
      ];

      const origRows = [
        [
          "Asignatura (4° Medio)",
          "Horario",
          "Pos. Original (Lista Espera)",
          "RUT",
          "Estudiante",
          "Curso Actual",
          "Correo",
          "Fecha Original Lista Espera (Respaldo)",
          "Fecha Inscripción Electivos"
        ]
      ];

      electives4M.forEach(el => {
        const elItems = wl4M.filter(w => w.electivo_id === el.id);
        const sortedByInscription = sortWaitlistItems(elItems, false);
        const sortedOriginal = sortWaitlistItems(elItems, true);

        const origPosMap = new Map();
        sortedOriginal.forEach((w, idx) => origPosMap.set(w.id, idx + 1));

        const hName = getScheduleName(el.horario_id);

        sortedByInscription.forEach((w, idx) => {
          const st = students.find(s => s.id === w.alumno_id);
          const postDate = getStudentInscriptionDate(w.alumno_id);
          compRows.push([
            el.nombre,
            hName,
            idx + 1,
            origPosMap.get(w.id) || '',
            st?.rut || '—',
            st ? formatNombre(st.nombre_completo).toUpperCase() : '—',
            st?.curso_actual || '—',
            st?.correo || '—',
            postDate ? 'Inscrito' : 'Sin inscripción (al final)',
            postDate ? formatChileanTime(postDate) : 'Sin inscripción',
            formatChileanTime(w.created_at)
          ]);
        });

        sortedOriginal.forEach((w, idx) => {
          const st = students.find(s => s.id === w.alumno_id);
          const postDate = getStudentInscriptionDate(w.alumno_id);
          origRows.push([
            el.nombre,
            hName,
            idx + 1,
            st?.rut || '—',
            st ? formatNombre(st.nombre_completo).toUpperCase() : '—',
            st?.curso_actual || '—',
            st?.correo || '—',
            formatChileanTime(w.created_at),
            postDate ? formatChileanTime(postDate) : 'Sin inscripción'
          ]);
        });
      });

      const autoFit = (rows) => {
        const ws = XLSX.utils.aoa_to_sheet(rows);
        ws['!views'] = [{ state: 'frozen', ySplit: 1 }];
        const cols = rows[0].map((_, c) => {
          let maxLen = 12;
          rows.forEach(r => {
            const v = r[c] !== undefined && r[c] !== null ? String(r[c]) : '';
            if (v.length > maxLen) maxLen = v.length;
          });
          return { wch: Math.min(maxLen + 3, 45) };
        });
        ws['!cols'] = cols;
        return ws;
      };

      XLSX.utils.book_append_sheet(wb, autoFit(compRows), "Orden Inscripcion 4M");
      XLSX.utils.book_append_sheet(wb, autoFit(origRows), "Respaldo Original 4M");

      const dateSuffix = new Date().toISOString().split('T')[0];
      XLSX.writeFile(wb, `Respaldo_ListaEspera_4M_${dateSuffix}.xlsx`);
      showToast("Respaldo Excel de Listas de Espera 4° Medio descargado.", "success");
    } catch (err) {
      console.error("Error exportando respaldo 4M:", err);
      showToast("Error al exportar respaldo: " + err.message, "error");
    }
  };

  // Exportar reporte de Roster por nivel (3M o 4M) a formato Excel (.xlsx) con múltiples pestañas
  const handleExportExcel = (nivelDestino) => {
    try {
      const wb = XLSX.utils.book_new();

      // 1. Filtrar los electivos asociados a este nivel
      const levelElectives = electives.filter(e => e.nivel_destino === nivelDestino);

      // --- PESTAÑA 1: Resumen General ---
      const summaryData = [
        ["REPORTES Y ROSTER DE POSTULACIÓN ELECTIVOS 2026", "", ""],
        ["Liceo Arturo Alessandri Palma - Providencia", "", ""],
        ["Nivel Destino:", nivelDestino === '3M' ? "3° Medio (3M)" : "4° Medio (4M)", ""],
        ["Fecha de Generación:", new Date().toLocaleString('es-CL', { timeZone: 'America/Santiago' }), ""],
        ["", "", ""],
        ["Asignatura / Modalidad", "Estudiantes Inscritos / Seleccionados", "En Lista de Espera"]
      ];

      // Sumar conteo por cada asignatura electiva
      levelElectives.forEach(el => {
        const enrolledCount = postulaciones.filter(p => p.electivo_id === el.id).length;
        const waitlistCount = waitlist.filter(w => w.electivo_id === el.id).length;
        summaryData.push([el.nombre, enrolledCount, waitlistCount]);
      });

      // Sumar conteo de alumnos de modalidad Técnico Profesional (Gastronomía)
      const tpRecords = eleccionesModalidad.filter(em => {
        const st = students.find(s => s.id === em.alumno_id);
        return em.modalidad === 'tecnico_profesional_gastronomia' && st && getStudentNivelDestino(st.curso_actual) === nivelDestino;
      });
      summaryData.push(["Técnico Profesional (Gastronomía)", tpRecords.length, 0]);

      const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
      
      // Autoajustar ancho de columnas para Resumen
      wsSummary['!cols'] = [
        { wch: 48 },
        { wch: 35 }
      ];

      XLSX.utils.book_append_sheet(wb, wsSummary, "Resumen General");

      // --- PESTAÑAS INDIVIDUALES POR CADA ELECTIVO ---
      levelElectives.forEach(el => {
        const elPosts = postulaciones.filter(p => p.electivo_id === el.id);
        const sheetRows = [];

        // Obtener el nombre del horario
        const schedule = horarios.find(h => h.id === el.horario_id || String(h.id) === String(el.horario_id))?.nombre || `Horario ${el.horario_id}`;
        
        // Encabezado superior de la hoja
        sheetRows.push([
          `HORARIO: ${schedule}`, "", `ASIGNATURA ELECTIVA: ${el.nombre}`
        ]);
        sheetRows.push([]); // Fila vacía

        // Generar 30 columnas genéricas de clases para asistencia
        const classColumns = Array.from({ length: 30 }, (_, i) => `${i + 1}`);

        // Encabezado de tabla
        sheetRows.push([
          "Nº", "Nº Lista", "RUT", "ESTUDIANTE", "CURSO", "CORREO", "HORA INGRESO", ...classColumns
        ]);

        elPosts.forEach((post, index) => {
          const st = students.find(s => s.id === post.alumno_id);
          if (st) {
            const dateStr = formatChileanTime(post.created_at);
            sheetRows.push([
              index + 1,
              "", // Nº Lista en blanco
              st.rut || "—",
              formatNombre(st.nombre_completo).toUpperCase(),
              st.curso_actual || "—",
              st.correo || "—",
              dateStr,
              ...Array(30).fill("")
            ]);
          }
        });

        // --- AGREGAR LISTA DE ESPERA ---
        const rawElWaitlist = waitlist.filter(w => w.electivo_id === el.id);
        const elWaitlist = nivelDestino === '4M'
          ? sortWaitlistItems(rawElWaitlist, false)
          : rawElWaitlist;
        if (elWaitlist.length > 0) {
          sheetRows.push([]); // Fila vacía para separar
          sheetRows.push(["LISTA DE ESPERA", "", "", "", "", "", "", ...Array(30).fill("")]);
          sheetRows.push(["Nº", "Nº Lista", "RUT", "ESTUDIANTE", "CURSO", "CORREO", "HORA INGRESO", ...classColumns]);
          
          elWaitlist.forEach((w, index) => {
            const st = students.find(s => s.id === w.alumno_id);
            if (st) {
              let dateStr = formatChileanTime(w.created_at);
              if (nivelDestino === '4M') {
                const postDate = getStudentInscriptionDate(w.alumno_id);
                dateStr = postDate
                  ? formatChileanTime(postDate)
                  : `${formatChileanTime(w.created_at)} (Sin inscr.)`;
              }
              sheetRows.push([
                index + 1,
                "",
                st.rut || "—",
                formatNombre(st.nombre_completo).toUpperCase(),
                st.curso_actual || "—",
                st.correo || "—",
                dateStr,
                ...Array(30).fill("")
              ]);
            }
          });
        }

        const ws = XLSX.utils.aoa_to_sheet(sheetRows);

        // Congelar primera fila (Header)
        ws['!views'] = [{ state: 'frozen', ySplit: 1 }];

        // Autoajustar ancho de las columnas según contenido
        const maxCols = sheetRows[0] ? sheetRows[0].length : 0;
        const colWidths = [];
        for (let c = 0; c < maxCols; c++) {
          let maxLen = 10;
          sheetRows.forEach(row => {
            const val = row[c] ? String(row[c]) : "";
            if (val.length > maxLen) maxLen = val.length;
          });
          colWidths.push({ wch: maxLen + 3 });
        }
        ws['!cols'] = colWidths;

        // Limitar nombre de pestaña a 30 caracteres para evitar errores en Excel
        let sheetName = el.nombre.substring(0, 25);
        let finalSheetName = sheetName;
        let counter = 1;
        while (wb.SheetNames.includes(finalSheetName)) {
          finalSheetName = `${sheetName.substring(0, 22)} (${counter++})`;
        }

        XLSX.utils.book_append_sheet(wb, ws, finalSheetName);
      });

      // --- PESTAÑA: TP GASTRONOMÍA ---
      const tpRows = [
        ["Nº", "RUT", "Nombre completo", "Curso actual", "Correo", "Modalidad", "Nivel destino", "Fecha selección"]
      ];

      tpRecords.forEach((rec, index) => {
        const st = students.find(s => s.id === rec.alumno_id);
        if (st) {
          const dateStr = formatChileanTime(rec.created_at);
          tpRows.push([
            index + 1,
            st.rut || "—",
            formatNombre(st.nombre_completo),
            st.curso_actual || "—",
            st.correo || "—",
            "Técnico Profesional (Gastronomía)",
            nivelDestino,
            dateStr
          ]);
        }
      });

      const wsTP = XLSX.utils.aoa_to_sheet(tpRows);

      // Congelar primera fila
      wsTP['!views'] = [{ state: 'frozen', ySplit: 1 }];

      // Autoajustar ancho de columnas para TP
      const tpMaxCols = tpRows[0] ? tpRows[0].length : 0;
      const tpColWidths = [];
      for (let c = 0; c < tpMaxCols; c++) {
        let maxLen = 10;
        tpRows.forEach(row => {
          const val = row[c] ? String(row[c]) : "";
          if (val.length > maxLen) maxLen = val.length;
        });
        tpColWidths.push({ wch: maxLen + 3 });
      }
      wsTP['!cols'] = tpColWidths;

      XLSX.utils.book_append_sheet(wb, wsTP, "TP Gastronomía");

      // --- GUARDAR ARCHIVO EXCEL ---
      XLSX.writeFile(wb, `roster_electivos_${nivelDestino}.xlsx`);
      showToast(`Roster ${nivelDestino} (.xlsx) exportado exitosamente.`, 'success');
    } catch (err) {
      console.error("Error al exportar Excel:", err);
      showToast("Error al generar el reporte Excel: " + err.message, 'error');
    }
  };

  const handleOpenEditStudentModal = (student) => {
    setEditingStudent({ ...student });
    setShowStudentModal(true);
  };

  const handleDeleteStudent = async (studentId, studentName) => {
    if (!window.confirm(`¿ESTÁS SEGURO que deseas eliminar permanentemente al alumno ${studentName}?\n\nEsta acción borrará todas sus postulaciones, confirmaciones y registros del sistema, dejándolo como si nunca hubiera existido.`)) {
      return;
    }
    try {
      showToast("Eliminando alumno...", "info");
      const { error } = await supabase.from('alumnos').delete().eq('id', studentId);
      if (error) throw error;
      setMantenimientoSelectedStudents(prev => prev.filter(id => id !== studentId));
      fetchAdminData();
      showToast(`Alumno ${studentName} eliminado con éxito.`, "success");
    } catch (e) {
      console.error("Error al eliminar alumno:", e);
      showToast("Error al eliminar alumno: " + e.message, "error");
    }
  };

  const handleDeleteSelectedStudents = async () => {
    if (mantenimientoSelectedStudents.length === 0) return;
    if (!window.confirm(`¿ESTÁS SEGURO que deseas eliminar permanentemente a los ${mantenimientoSelectedStudents.length} alumnos seleccionados?\n\nEsta acción no se puede deshacer.`)) {
      return;
    }
    try {
      showToast(`Eliminando ${mantenimientoSelectedStudents.length} alumnos...`, "info");
      const { error } = await supabase.from('alumnos').delete().in('id', mantenimientoSelectedStudents);
      if (error) throw error;
      setMantenimientoSelectedStudents([]);
      fetchAdminData();
      showToast(`Se han eliminado ${mantenimientoSelectedStudents.length} alumnos con éxito.`, "success");
    } catch (e) {
      console.error("Error al eliminar alumnos masivamente:", e);
      showToast("Error al eliminar alumnos: " + e.message, "error");
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!newStudentData.rut || !newStudentData.nombre_completo || !newStudentData.curso_actual) {
      showToast("Por favor completa los campos obligatorios (RUT, Nombre, Curso).", "warning");
      return;
    }
    
    // Simple RUT formatting/validation (can be improved based on specific needs)
    const rutClean = newStudentData.rut.replace(/[^0-9kK]/g, '').toUpperCase();
    if (rutClean.length < 8) {
      showToast("RUT inválido. Verifica el formato.", "warning");
      return;
    }

    try {
      setIsAddingStudent(true);
      showToast("Añadiendo estudiante...", "info");
      
      const { error } = await supabase.from('alumnos').insert([{
        rut: rutClean,
        nombre_completo: newStudentData.nombre_completo,
        correo: newStudentData.correo || null,
        curso_actual: newStudentData.curso_actual
      }]);
      
      if (error) throw error;
      
      setShowAddStudentModal(false);
      setNewStudentData({ rut: '', nombre_completo: '', correo: '', curso_actual: '' });
      fetchAdminData();
      showToast("Estudiante añadido con éxito.", "success");
    } catch (error) {
      console.error("Error al añadir estudiante:", error);
      showToast("Error: " + error.message, "error");
    } finally {
      setIsAddingStudent(false);
    }
  };

  const getStudentStatusString = (st) => {
    const stPosts = postulaciones.filter(p => p.alumno_id === st.id);
    const stModRecord = eleccionesModalidad.find(m => m.alumno_id === st.id);
    const studentModality = stModRecord ? stModRecord.modalidad : null;
    const isTP = studentModality === 'tecnico_profesional_gastronomia';
    const hasSubmitted = isTP || stPosts.length > 0;
    
    if (isTP) return 'TP';
    if (hasSubmitted) return 'Enviado (CH)';
    if (studentModality === 'cientifico_humanista') return 'Eligiendo';
    return 'Pendiente';
  };

  const handleSaveStudentDetails = async (e) => {
    e.preventDefault();
    try {
      const { error } = await supabase
        .from('alumnos')
        .update({
          nombre_completo: editingStudent.nombre_completo,
          rut: editingStudent.rut,
          correo: editingStudent.correo,
          curso_actual: editingStudent.curso_actual,
          correo_apoderado_1: editingStudent.correo_apoderado_1,
          correo_apoderado_2: editingStudent.correo_apoderado_2
        })
        .eq('id', editingStudent.id);

      if (error) throw error;

      showToast("Datos del estudiante actualizados con éxito.", "success");
      setShowStudentModal(false);
      fetchAdminData(false); // Refrescar de forma silenciosa de fondo
    } catch (err) {
      console.error("Error al actualizar alumno:", err);
      showToast("No se pudieron guardar los cambios: " + err.message, "error");
    }
  };

  // ==========================================
  // SYSTEM MAINTENANCE HANDLERS
  // ==========================================
  const normalizeRut = (rut) => {
    if (!rut) return '';
    return String(rut).replace(/[\s\.\-]/g, '').toUpperCase();
  };

  const findColumnIndex = (headers, possibleNames) => {
    return headers.findIndex(h => {
      if (!h) return false;
      const cleanedHeader = String(h).toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      return possibleNames.some(p => cleanedHeader === p.toLowerCase().trim());
    });
  };

  const processImportedRoster = async (rawRows) => {
    setIsImporting(true);
    setImportSummary(null);
    try {
      const headers = rawRows[0];
      
      const rutIdx = findColumnIndex(headers, ['rut', 'r.u.t', 'run', 'identificacion', 'id', 'rut_alumno']);
      const nombreIdx = findColumnIndex(headers, ['nombre completo', 'nombre', 'nombre_completo', 'nombres', 'estudiante', 'alumno', 'nombre completo estudiante']);
      const correoIdx = findColumnIndex(headers, ['correo', 'email', 'correo electronico', 'mail', 'correo_estudiante', 'correo estudiante']);
      const cursoIdx = findColumnIndex(headers, ['curso actual', 'curso_actual', 'curso', 'grado', 'nivel', 'curso estudiante']);
      const apoderado1Idx = findColumnIndex(headers, ['correo_apoderado_1', 'correo apoderado 1', 'apoderado 1', 'email apoderado 1', 'correo_apoderado1', 'apoderado1', 'correo_apoderado_1_estudiante']);
      const apoderado2Idx = findColumnIndex(headers, ['correo_apoderado_2', 'correo apoderado 2', 'apoderado 2', 'email apoderado 2', 'correo_apoderado2', 'apoderado2', 'correo_apoderado_2_estudiante']);
      const activoIdx = findColumnIndex(headers, ['activo', 'active', 'habilitado', 'vigente']);

      if (rutIdx === -1) {
        showToast("No se encontró la columna 'RUT' en el archivo. Por favor verifica las cabeceras.", "error");
        return;
      }

      // Fetch all existing students first to do in-memory lookup
      const { data: existingStudents, error } = await supabase
        .from('alumnos')
        .select('*');
        
      if (error) {
        showToast("Error al obtener alumnos existentes para la comparación: " + error.message, "error");
        return;
      }

      // Create lookup map of normalized RUT -> student object
      const studentsMap = {};
      existingStudents.forEach(st => {
        const norm = normalizeRut(st.rut);
        if (norm) {
          studentsMap[norm] = st;
        }
      });

      let insertedCount = 0;
      let updatedCount = 0;
      let errorCount = 0;
      const errorsList = [];

      // Loop through rows
      for (let i = 1; i < rawRows.length; i++) {
        const row = rawRows[i];
        if (!row || row.length === 0) continue;
        
        // Check if the row is empty (all values are empty)
        const isEmpty = row.every(val => val === undefined || val === null || String(val).trim() === '');
        if (isEmpty) continue;

        const rawRut = row[rutIdx];
        if (!rawRut) {
          errorCount++;
          errorsList.push(`Fila ${i + 1}: RUT vacío.`);
          continue;
        }

        const normRut = normalizeRut(rawRut);
        const nombre = nombreIdx !== -1 && row[nombreIdx] ? String(row[nombreIdx]).trim() : '';
        const correo = correoIdx !== -1 && row[correoIdx] ? String(row[correoIdx]).trim() : '';
        const curso = cursoIdx !== -1 && row[cursoIdx] ? String(row[cursoIdx]).trim() : '3° Medio';
        const apoderado1 = apoderado1Idx !== -1 && row[apoderado1Idx] ? String(row[apoderado1Idx]).trim() : null;
        const apoderado2 = apoderado2Idx !== -1 && row[apoderado2Idx] ? String(row[apoderado2Idx]).trim() : null;
        
        let activo = true;
        if (activoIdx !== -1 && row[activoIdx] !== undefined && row[activoIdx] !== null) {
          const actVal = String(row[activoIdx]).toLowerCase().trim();
          if (actVal === 'false' || actVal === '0' || actVal === 'no' || actVal === 'inactivo') {
            activo = false;
          }
        }

        const existingStudent = studentsMap[normRut];
        
        const payload = {
          rut: String(rawRut).trim(),
          nombre_completo: nombre,
          correo: correo,
          curso_actual: curso,
          correo_apoderado_1: apoderado1 || null,
          correo_apoderado_2: apoderado2 || null,
          activo: activo
        };

        try {
          if (existingStudent) {
            // UPDATE existing student
            const { error: updErr } = await supabase
              .from('alumnos')
              .update(payload)
              .eq('id', existingStudent.id);
              
            if (updErr) throw updErr;
            updatedCount++;
          } else {
            // INSERT new student
            const { error: insErr } = await supabase
              .from('alumnos')
              .insert([payload]);
              
            if (insErr) throw insErr;
            insertedCount++;
          }
        } catch (err) {
          console.error(`Error en fila ${i + 1}:`, err);
          errorCount++;
          errorsList.push(`Fila ${i + 1} (RUT: ${rawRut}): ${err.message}`);
        }
      }

      // Update UI and refresh admin data
      await fetchAdminData(false);
      
      setImportSummary({
        show: true,
        inserted: insertedCount,
        updated: updatedCount,
        errors: errorCount,
        errorsList: errorsList
      });
      
      showToast(`Mantención de nómina finalizada. Insertados: ${insertedCount}, Actualizados: ${updatedCount}, Errores: ${errorCount}`, errorCount > 0 ? "warning" : "success");
    } catch (err) {
      console.error("Error al importar nómina:", err);
      showToast("Error al procesar la carga masiva: " + err.message, "error");
    } finally {
      setIsImporting(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Parse raw rows (header: 1 returns array of arrays)
        const rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        if (rawRows.length < 2) {
          showToast("El archivo está vacío o no tiene suficientes filas.", "error");
          return;
        }
        
        await processImportedRoster(rawRows);
      } catch (err) {
        console.error("Error al leer archivo:", err);
        showToast("Error al procesar archivo: " + err.message, "error");
      }
    };
    reader.readAsArrayBuffer(file);
    // Reset file input value so same file can be uploaded again
    e.target.value = null;
  };

  const handleSchoolYearReset = async (e) => {
    e.preventDefault();
    if (resetConfirmationText !== 'REINICIAR') {
      showToast("Debes escribir la palabra REINICIAR exactamente para confirmar.", "error");
      return;
    }

    setIsResetting(true);
    try {
      // Execute the reiniciar_ano_escolar RPC
      const { data, error } = await supabase.rpc('reiniciar_ano_escolar', {
        p_limpiar_electivos: resetTargetLevel === 'ALL' ? !resetPreserveElectivos : false,
        p_target_level: resetTargetLevel
      });

      if (error) throw error;

      if (data && data.success === false) {
        throw new Error(data.message);
      }

      showToast(data?.message || "Año escolar reiniciado correctamente.", "success");
      setShowResetModal(false);
      setResetConfirmationText('');
      await fetchAdminData(true);
    } catch (err) {
      console.error("Error al reiniciar año escolar:", err);
      showToast("No se pudo reiniciar el año escolar: " + err.message, "error");
    } finally {
      setIsResetting(false);
    }
  };

  const fileInputRef = React.useRef(null);

  const handleRestoreFromExcel = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsResetting(true);
    showToast("Analizando archivo Excel...", "info");

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const ab = evt.target.result;
        const wb = XLSX.read(ab, { type: 'array' });

        const postsToInsert = [];
        const waitlistsToInsert = [];
        const modalidadesToInsert = [];
        const alumnosToUpdate = new Set();

        for (const sheetName of wb.SheetNames) {
          const ws = wb.Sheets[sheetName];
          const data = XLSX.utils.sheet_to_json(ws, { header: 1 }); // array de arrays

          if (sheetName === 'Resumen General') continue;

          if (sheetName.includes('TP Gastronomía')) {
            let started = false;
            for (let i = 0; i < data.length; i++) {
              const row = data[i];
              if (!row || row.length === 0) continue;
              if (row[0] === 'Nº' && row[1] === 'RUT') {
                started = true;
                continue;
              }
              if (started) {
                const rut = row[1];
                if (!rut || rut === '—') continue;
                const student = students.find(s => s.rut === rut);
                if (student) {
                  modalidadesToInsert.push({ alumno_id: student.id, modalidad: 'tecnico_profesional_gastronomia' });
                  alumnosToUpdate.add(student.id);
                }
              }
            }
          } else {
            // Electivo normal
            // El nombre exacto viene en la fila 0, columna 2
            const firstRow = data[0];
            if (!firstRow || !firstRow[2] || typeof firstRow[2] !== 'string' || !firstRow[2].startsWith('ASIGNATURA ELECTIVA: ')) {
              console.warn(`Hoja ${sheetName} no tiene el formato esperado, se omite.`);
              continue;
            }
            const exactElectiveName = firstRow[2].replace('ASIGNATURA ELECTIVA: ', '').trim();
            
            // Buscar coincidencia exacta en electivos
            const matchedElectives = electives.filter(el => el.nombre.trim() === exactElectiveName);
            if (matchedElectives.length === 0) {
              console.warn(`No se encontró el electivo exacto para: ${exactElectiveName}`);
              continue;
            }

            let started = false;
            let isWaitlist = false;

            for (let i = 0; i < data.length; i++) {
              const row = data[i];
              if (!row || row.length === 0) continue;

              if (row[0] === 'LISTA DE ESPERA') {
                isWaitlist = true;
                started = false;
                continue;
              }

              if (row[0] === 'Nº' && row[2] === 'RUT') {
                started = true;
                continue;
              }

              if (started) {
                const rut = row[2];
                if (!rut || rut === '—') continue;
                const student = students.find(s => s.rut === rut);
                if (student) {
                  // Validar que el electivo pertenece al nivel de destino real del estudiante
                  const studentDestino = getStudentNivelDestino(student.curso_actual);
                  const targetElectivo = matchedElectives.find(el => el.nivel_destino === studentDestino);
                  
                  if (!targetElectivo) {
                    console.warn(`No se encontró el electivo ${exactElectiveName} para el nivel de destino ${studentDestino} del estudiante ${student.rut}`);
                    continue;
                  }

                  if (isWaitlist) {
                    waitlistsToInsert.push({ alumno_id: student.id, electivo_id: targetElectivo.id });
                  } else {
                    postsToInsert.push({ alumno_id: student.id, electivo_id: targetElectivo.id, horario_id: targetElectivo.horario_id });
                  }
                  alumnosToUpdate.add(student.id);
                }
              }
            }
          }
        }

        if (postsToInsert.length === 0 && modalidadesToInsert.length === 0) {
          showToast("No se encontraron registros válidos para restaurar.", "warning");
          setIsResetting(false);
          if (fileInputRef.current) fileInputRef.current.value = '';
          return;
        }

        showToast(`Restaurando ${alumnosToUpdate.size} alumnos...`, "info");

        // Deduplicar arrays para evitar error de ON CONFLICT en la misma transacción
        const uniqueModalidadesMap = new Map();
        for (const m of modalidadesToInsert) uniqueModalidadesMap.set(m.alumno_id, m);
        const finalModalidadesToInsert = Array.from(uniqueModalidadesMap.values());

        const uniquePostsMap = new Map();
        for (const p of postsToInsert) uniquePostsMap.set(`${p.alumno_id}_${p.horario_id}`, p);
        const finalPostsToInsert = Array.from(uniquePostsMap.values());

        const uniqueWaitlistsMap = new Map();
        for (const w of waitlistsToInsert) uniqueWaitlistsMap.set(`${w.alumno_id}_${w.electivo_id}`, w);
        const finalWaitlistsToInsert = Array.from(uniqueWaitlistsMap.values());

        // Insertar modalidades
        if (finalModalidadesToInsert.length > 0) {
          const { error } = await supabase.from('elecciones_modalidad').upsert(finalModalidadesToInsert, { onConflict: 'alumno_id' });
          if (error) throw error;
        }

        // Insertar postulaciones
        if (finalPostsToInsert.length > 0) {
          const { error } = await supabase.from('postulaciones').upsert(finalPostsToInsert, { onConflict: 'alumno_id, horario_id' });
          if (error) throw error;
        }

        // Insertar listas de espera
        if (finalWaitlistsToInsert.length > 0) {
          const { error } = await supabase.from('lista_espera').upsert(finalWaitlistsToInsert, { onConflict: 'alumno_id, electivo_id' });
          if (error) throw error;
        }

        // Actualizar alumnos (batch de a 200)
        const alumnosArray = Array.from(alumnosToUpdate);
        if (alumnosArray.length > 0) {
          const chunkSize = 200;
          for (let i = 0; i < alumnosArray.length; i += chunkSize) {
            const chunk = alumnosArray.slice(i, i + chunkSize);
            const { error } = await supabase.from('alumnos')
              .update({ ya_postulo: true, estado_correo: 'enviado' })
              .in('id', chunk);
            if (error) throw error;
          }
        }

        showToast(`¡Éxito! Se restauró la información de ${alumnosArray.length} alumnos.`, "success");
        await fetchAdminData(true);
      } catch (err) {
        console.error("Error restaurando Excel:", err);
        showToast("Error al restaurar: " + err.message, "error");
      } finally {
        setIsResetting(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleExportAcusesExcel = () => {
    try {
      const reportRows = acuseRecibos.map(ac => {
        const student = students.find(s => s.id === ac.alumno_id) || {};
        return {
          'Estudiante': student.nombre_completo || 'Desconocido',
          'RUT Estudiante': student.rut || '—',
          'Curso Estudiante': student.curso_actual || '—',
          'Correo Apoderado': ac.correo_destinatario || '—',
          'Tipo de Apoderado': ac.tipo_confirmacion === 'apoderado_1' ? 'Principal (1)' : 'Secundario (2)',
          'Estado': ac.confirmado ? 'CONFIRMADO' : 'PENDIENTE',
          'Fecha Confirmación': formatChileanTime(ac.confirmado_at),
          'Fecha Creación Envío': formatChileanTime(ac.created_at),
          'Navegador/Dispositivo': ac.user_agent || '—',
          'Dirección IP': ac.ip_address || '—'
        };
      });

      const ws = XLSX.utils.json_to_sheet(reportRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Acuses Apoderados');

      XLSX.writeFile(wb, `Reporte_Acuses_Apoderados_${new Date().toISOString().slice(0, 10)}.xlsx`);
      showToast("Reporte de acuses exportado exitosamente a Excel.", "success");
    } catch (err) {
      console.error("Error al exportar acuses a Excel:", err);
      showToast("No se pudo exportar el reporte a Excel: " + err.message, "error");
    }
  };

  // UI Helper for Refresh Indicator
  const getUpdateIndicator = () => {
    return (
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '5px 12px',
        borderRadius: '20px',
        fontSize: '11px',
        fontWeight: 'bold',
        backgroundColor: 'rgba(59, 130, 246, 0.15)',
        color: '#3b82f6',
        border: '1px solid #3b82f6',
        transition: 'all 0.3s ease'
      }}>
        <span style={{
          width: '7px',
          height: '7px',
          borderRadius: '50%',
          backgroundColor: '#3b82f6',
          display: 'inline-block',
          animation: 'laap-pulse 2s infinite'
        }} />
        <span>Actualizado automáticamente {lastUpdated ? `(Última: ${lastUpdated})` : ''}</span>
      </div>
    );
  };
  // Calcular estadísticas reales filtradas por nivel
  const filteredStudentsForStats = students.filter(st => {
    const stNivel = getStudentNivelDestino(st.curso_actual);
    if (statsFilter === 'all') return stNivel !== null;
    return stNivel === statsFilter;
  });

  const filteredCuposForStats = cupos.filter(c => {
    const el = electives.find(e => e.id === c.electivo_id || e.id === c.id);
    if (statsFilter === 'all') return true;
    return el?.nivel_destino === statsFilter;
  });

  const filteredWaitlistForStats = waitlist.filter(w => {
    const el = electives.find(e => e.id === w.electivo_id);
    if (statsFilter === 'all') return true;
    return el?.nivel_destino === statsFilter;
  });

  const totalStudentsCount = filteredStudentsForStats.length;
  const completedStudentsCount = filteredStudentsForStats.filter(st => 
    postulaciones.some(p => p.alumno_id === st.id) || 
    eleccionesModalidad.some(m => m.alumno_id === st.id && m.modalidad === 'tecnico_profesional_gastronomia')
  ).length;
  const pendingStudentsCount = totalStudentsCount - completedStudentsCount;
  const participationRate = totalStudentsCount > 0 ? Math.round((completedStudentsCount / totalStudentsCount) * 100) : 0;

  // Contar reservas temporales activas de acuerdo al filtro
  const activeTempReservationsCount = temporaryReservations.filter(r => {
    if (statsFilter === 'all') return true;
    const matchedEl = electives.find(e => e.id === r.electivo_id);
    return matchedEl?.nivel_destino === statsFilter;
  }).length;

  const totalSeatsCapacity = filteredCuposForStats.reduce((acc, c) => acc + (c.cupos_maximos || 0), 0);
  const totalSeatsOccupied = filteredCuposForStats.reduce((acc, c) => acc + (c.cupos_ocupados || 0), 0);
  
  // Cupos estrictamente libres (restando postulaciones y reservas temporales)
  const totalSeatsRemaining = Math.max(0, totalSeatsCapacity - totalSeatsOccupied - activeTempReservationsCount);
  const totalWaitlistedCount = filteredWaitlistForStats.length;

  const filteredAcuseRecibos = acuseRecibos.filter(ac => {
    const student = students.find(s => s.id === ac.alumno_id) || {};
    const studentName = (student.nombre_completo || '').toLowerCase();
    const studentRut = (student.rut || '').toLowerCase();
    const apoderadoEmail = (ac.correo_destinatario || '').toLowerCase();
    
    const matchesSearch = studentName.includes(acuseSearchQuery.toLowerCase()) || 
                          studentRut.includes(acuseSearchQuery.toLowerCase()) ||
                          apoderadoEmail.includes(acuseSearchQuery.toLowerCase());
                          
    const matchesFilter = acuseFilter === 'all' || 
                          (acuseFilter === 'pending' && !ac.confirmado) || 
                          (acuseFilter === 'confirmed' && ac.confirmado);
                          
    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <div className="laap-loading-container">
        <div className="laap-spinner"></div>
        <p>Cargando panel de administración UTP...</p>
      </div>
    );
  }

  return (
    <div className="laap-admin-dashboard">
      <Navbar />

      {/* Estilo auto-contenido para animación de pulso */}
      <style>{`
        @keyframes laap-pulse {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 currentColor; opacity: 0.7; }
          70% { transform: scale(1); box-shadow: 0 0 0 5px rgba(0,0,0,0); opacity: 1; }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(0,0,0,0); opacity: 0.7; }
        }
      `}</style>

      <main className="admin-dashboard-main">
        {errorMsg && (
          <div style={{
            padding: '12px 16px',
            backgroundColor: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid #ef4444',
            color: '#f87171',
            borderRadius: '8px',
            fontSize: '13px',
            marginBottom: '20px',
            lineHeight: '1.4'
          }}>
            ⚠️ {errorMsg}
            <button
              onClick={() => fetchAdminData(true)}
              style={{ background: 'none', border: 'none', color: '#60a5fa', textDecoration: 'underline', cursor: 'pointer', marginLeft: '8px', padding: 0 }}
            >
              Reintentar Consulta
            </button>
          </div>
        )}

        {/* Encabezado y Descarga */}
        <div className="admin-header-row animate-fadeIn">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <div>
              <h1 style={{ margin: 0 }}>Dashboard Administrativo UTP</h1>
              <p>Control del proceso, asignación de vacantes y visualización en tiempo real.</p>
            </div>
            {getUpdateIndicator()}
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button className="laap-btn-success" onClick={() => handleExportExcel('3M')} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileSpreadsheet size={18} />
              <span>Exportar Roster 3M (.xlsx)</span>
            </button>
            <button className="laap-btn-success" onClick={() => handleExportExcel('4M')} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#0d9488', borderColor: '#0d9488' }}>
              <FileSpreadsheet size={18} />
              <span>Exportar Roster 4M (.xlsx)</span>
            </button>
          </div>
        </div>

        {/* TARJETAS SUPERIORES: ESTADOS DE LOS PROCESOS */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '20px',
          marginBottom: '24px'
        }} className="animate-fadeIn">
          {/* Proceso 3M */}
          <div style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            padding: '20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
            boxShadow: 'var(--shadow-subtle)'
          }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                Proceso futuro 3° Medio
              </h3>
              <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                (Para alumnos actuales de 2° Medio)
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: activeProcess3M?.activo ? '#10b981' : '#f59e0b',
                  display: 'inline-block'
                }} />
                <strong style={{ fontSize: '13px', color: activeProcess3M?.activo ? '#10b981' : '#f59e0b' }}>
                  {activeProcess3M?.activo ? 'ABIERTO' : 'CERRADO'}
                </strong>
              </div>
              {activeProcess3M?.activo ? (
                <button
                  onClick={() => handleCloseProcess('3M')}
                  className="laap-btn-danger"
                  style={{ margin: 0, padding: '6px 12px', fontSize: '12px' }}
                >
                  Cerrar
                </button>
              ) : (
                <button
                  onClick={() => handleOpenProcess('3M')}
                  className="laap-btn-success"
                  style={{ margin: 0, padding: '6px 12px', fontSize: '12px' }}
                >
                  Abrir
                </button>
              )}
            </div>
          </div>

          {/* Proceso 4M */}
          <div style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            padding: '20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
            boxShadow: 'var(--shadow-subtle)'
          }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                Proceso futuro 4° Medio
              </h3>
              <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                (Para alumnos actuales de 3° Medio)
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: activeProcess4M?.activo ? '#10b981' : '#f59e0b',
                  display: 'inline-block'
                }} />
                <strong style={{ fontSize: '13px', color: activeProcess4M?.activo ? '#10b981' : '#f59e0b' }}>
                  {activeProcess4M?.activo ? 'ABIERTO' : 'CERRADO'}
                </strong>
              </div>
              {activeProcess4M?.activo ? (
                <button
                  onClick={() => handleCloseProcess('4M')}
                  className="laap-btn-danger"
                  style={{ margin: 0, padding: '6px 12px', fontSize: '12px' }}
                >
                  Cerrar
                </button>
              ) : (
                <button
                  onClick={() => handleOpenProcess('4M')}
                  className="laap-btn-success"
                  style={{ margin: 0, padding: '6px 12px', fontSize: '12px' }}
                >
                  Abrir
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Pestañas de Navegación */}
        <div className="admin-tabs">
          <button
            className={`admin-tab-btn ${activeTab === 'stats' ? 'active' : ''}`}
            onClick={() => setActiveTab('stats')}
          >
            <BarChart3 size={16} />
            <span>Estadísticas</span>
          </button>
          <button
            className={`admin-tab-btn ${activeTab === 'postulaciones' ? 'active' : ''}`}
            onClick={() => setActiveTab('postulaciones')}
          >
            <CheckCircle size={16} />
            <span>Postulaciones ({postulaciones.length / 3})</span>
          </button>
          <button
            className={`admin-tab-btn ${activeTab === 'lista_espera' ? 'active' : ''}`}
            onClick={() => setActiveTab('lista_espera')}
          >
            <ListOrdered size={16} />
            <span>Listas de Espera ({waitlist.length})</span>
          </button>
          <button
            className={`admin-tab-btn ${activeTab === 'electivos_3m' ? 'active' : ''}`}
            onClick={() => setActiveTab('electivos_3m')}
          >
            <BookOpen size={16} />
            <span>Gestionar 3° Medio ({electives.filter(e => e.nivel_destino === '3M').length})</span>
          </button>
          <button
            className={`admin-tab-btn ${activeTab === 'electivos_4m' ? 'active' : ''}`}
            onClick={() => setActiveTab('electivos_4m')}
          >
            <BookOpen size={16} />
            <span>Gestionar 4° Medio ({electives.filter(e => e.nivel_destino === '4M').length})</span>
          </button>
          <button
            className={`admin-tab-btn ${activeTab === 'alumnos' ? 'active' : ''}`}
            onClick={() => setActiveTab('alumnos')}
          >
            <Users size={16} />
            <span>Roster Alumnos ({students.length})</span>
          </button>
          <button
            className={`admin-tab-btn ${activeTab === 'modalidades_tp' ? 'active' : ''}`}
            onClick={() => setActiveTab('modalidades_tp')}
          >
            <GraduationCap size={16} />
            <span>Modalidades TP ({eleccionesModalidad.filter(m => m.modalidad === 'tecnico_profesional_gastronomia').length})</span>
          </button>
          <button
            className={`admin-tab-btn ${activeTab === 'mantenimiento' ? 'active' : ''}`}
            onClick={() => setActiveTab('mantenimiento')}
          >
            <Settings size={16} />
            <span>Mantenimiento</span>
          </button>
          <button
            className={`admin-tab-btn ${activeTab === 'acuses' ? 'active' : ''}`}
            onClick={() => setActiveTab('acuses')}
          >
            <ShieldCheck size={16} />
            <span>Acuses de Recibo ({acuseRecibos.length})</span>
          </button>
        </div>

        {/* SECCIÓN 1: ESTADÍSTICAS */}
        {activeTab === 'stats' && (
          <div className="admin-tab-content animate-fadeIn">
            {/* Filtro de estadísticas por nivel */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              padding: '12px 16px',
              marginBottom: '20px',
              boxShadow: 'var(--shadow-subtle)'
            }}>
              <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>
                Filtrar métricas y KPIs generales:
              </span>
              <select
                value={statsFilter}
                onChange={(e) => setStatsFilter(e.target.value)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-input)',
                  color: 'var(--text-primary)',
                  fontWeight: 'bold',
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                <option value="all">Mostrar Ambos Niveles (Todos)</option>
                <option value="3M">Proceso 3° Medio (Futuro)</option>
                <option value="4M">Proceso 4° Medio (Futuro)</option>
              </select>
            </div>

            {/* Tarjetas KPI */}
            <div className="kpi-grid" style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '16px',
              marginBottom: '24px'
            }}>
              <div className="kpi-card">
                <span className="kpi-label">Matrícula Estudiantes</span>
                <span className="kpi-value">{totalStudentsCount}</span>
                <span className="kpi-trend">Roster total en el sistema</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Participación (Final)</span>
                <span className="kpi-value">{participationRate}%</span>
                <div className="participation-bar-wrapper">
                  <div className="participation-bar" style={{ width: `${participationRate}%` }} />
                </div>
                <span className="kpi-trend">
                  {completedStudentsCount} listos / {pendingStudentsCount} pendientes
                </span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Reservas Temporales</span>
                <span className="kpi-value" style={{ color: '#fbbf24' }}>{activeTempReservationsCount}</span>
                <span className="kpi-trend">Cupos retenidos por 1 min</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Cupos Libres Reales</span>
                <span className="kpi-value" style={{ color: '#34d399' }}>{totalSeatsRemaining}</span>
                <span className="kpi-trend">
                  Resta postulaciones y reservas
                </span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Lista de Espera</span>
                <span className="kpi-value">{totalWaitlistedCount}</span>
                <span className="kpi-trend">Esperando liberación</span>
              </div>
            </div>
            {/* Ocupación por Electivos */}
            <div className="admin-section-card">
              <h2>Monitoreo de Vacantes por Asignatura</h2>
              <p style={{ marginBottom: '24px' }}>Capacidad real y demanda inmediata de cada electivo por nivel.</p>

              <div className="monitoreo-columnas-container" style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
                gap: '24px'
              }}>
                {/* COLUMNA 1: 3° MEDIO */}
                <div className="monitoreo-columna">
                  <h3 style={{
                    fontSize: '15px',
                    fontWeight: 'bold',
                    color: '#60a5fa',
                    borderBottom: '2px solid rgba(59, 130, 246, 0.15)',
                    paddingBottom: '8px',
                    marginBottom: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}>
                    <BookOpen size={16} />
                    Asignaturas 3° Medio (3M)
                  </h3>
                  <div className="stats-electives-list" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {(() => {
                      const electives3M = cupos.filter(c => {
                        const el = electives.find(e => e.id === c.electivo_id || e.id === c.id);
                        return el?.nivel_destino === '3M';
                      });

                      if (electives3M.length === 0) {
                        return <div style={{ textAlign: 'center', padding: '16px', color: '#9ca3af', fontSize: '13px', fontStyle: 'italic' }}>No hay registros para 3M.</div>;
                      }

                      return electives3M.map(el => {
                        const activeTempForEl = temporaryReservations.filter(r => r.electivo_id === el.electivo_id || r.electivo_id === el.id);
                        const tempCount = activeTempForEl.length;
                        const livePercent = el.cupos_maximos > 0 ? Math.round(((el.cupos_ocupados + tempCount) / el.cupos_maximos) * 100) : 0;
                        const order = el.horario_orden || 1;
                        return (
                          <div key={el.electivo_id || el.id} className="stat-elective-row" style={{ borderLeft: `5px solid ${String(order) === '1' ? '#d97706' : String(order) === '2' ? '#db2777' : '#2563eb'}`, padding: '12px 16px', margin: 0 }}>
                            <div className="stat-el-info">
                              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                                <strong style={{ fontSize: '13.5px' }}>{el.nombre}</strong>
                                {tempCount > 0 && (
                                  <span style={{
                                    backgroundColor: 'rgba(245, 158, 11, 0.15)',
                                    border: '1px solid #f59e0b',
                                    color: '#fbbf24',
                                    padding: '1px 6px',
                                    borderRadius: '4px',
                                    fontSize: '9.5px',
                                    fontWeight: 'bold',
                                    marginLeft: '8px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px'
                                  }}>
                                    <Clock size={10} /> {tempCount} reservado(s) temp.
                                  </span>
                                )}
                              </div>
                              <span className="stat-el-sub" style={{ fontSize: '11px', marginTop: '2px' }}>
                                {el.horario_nombre || `Horario ${order}`} | Área {el.area_codigo || 'A'} | {el.profesor || el.docente || 'Docente UTP'}
                              </span>
                            </div>

                            <div className="stat-el-progress-col" style={{ width: '100%', gap: '10px', marginTop: '8px' }}>
                              <div className="stat-progress-bar-container" style={{ height: '8px' }}>
                                <div className={`stat-progress-bar ${livePercent >= 100 ? 'full' : ''}`} style={{ width: `${livePercent}%` }} />
                              </div>
                              <span className="stat-percent-text" style={{ fontSize: '11px', minWidth: '105px' }}>
                                {el.cupos_ocupados} firmes {tempCount > 0 ? `+ ${tempCount} temp ` : ''}/ {el.cupos_maximos} ({livePercent}%)
                              </span>
                            </div>

                            {activeTempForEl.length > 0 && (
                              <div style={{
                                fontSize: '10px',
                                color: '#9ca3af',
                                marginTop: '8px',
                                padding: '6px 8px',
                                borderRadius: '4px',
                                backgroundColor: 'rgba(255, 255, 255, 0.02)',
                                borderLeft: '2px solid #f59e0b',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '2px'
                              }}>
                                <strong style={{ color: 'var(--text-secondary)' }}>Reservas activas (expiración):</strong>
                                {activeTempForEl.map(r => {
                                  const studentObj = students.find(s => s.id === r.alumno_id);
                                  const studentName = studentObj ? studentObj.nombre_completo : 'Estudiante';
                                  const secondsLeft = Math.max(0, Math.round((new Date(r.expires_at).getTime() - Date.now()) / 1000));
                                  const mins = Math.floor(secondsLeft / 60);
                                  const secs = secondsLeft % 60;
                                  const expiryFormatted = secondsLeft > 0 ? `${mins}:${String(secs).padStart(2, '0')}` : 'expirado';
                                  return (
                                    <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <span>• {studentName}</span>
                                      <span style={{ color: '#fbbf24', fontWeight: 'bold' }}>{expiryFormatted}</span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>

                {/* COLUMNA 2: 4° MEDIO */}
                <div className="monitoreo-columna">
                  <h3 style={{
                    fontSize: '15px',
                    fontWeight: 'bold',
                    color: '#10b981',
                    borderBottom: '2px solid rgba(16, 185, 129, 0.15)',
                    paddingBottom: '8px',
                    marginBottom: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}>
                    <GraduationCap size={16} style={{ color: '#10b981' }} />
                    Asignaturas 4° Medio (4M)
                  </h3>
                  <div className="stats-electives-list" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {(() => {
                      const electives4M = cupos.filter(c => {
                        const el = electives.find(e => e.id === c.electivo_id || e.id === c.id);
                        return el?.nivel_destino === '4M';
                      });

                      if (electives4M.length === 0) {
                        return <div style={{ textAlign: 'center', padding: '16px', color: '#9ca3af', fontSize: '13px', fontStyle: 'italic' }}>No hay registros para 4M.</div>;
                      }

                      return electives4M.map(el => {
                        const activeTempForEl = temporaryReservations.filter(r => r.electivo_id === el.electivo_id || r.electivo_id === el.id);
                        const tempCount = activeTempForEl.length;
                        const livePercent = el.cupos_maximos > 0 ? Math.round(((el.cupos_ocupados + tempCount) / el.cupos_maximos) * 100) : 0;
                        const order = el.horario_orden || 1;
                        return (
                          <div key={el.electivo_id || el.id} className="stat-elective-row" style={{ borderLeft: `5px solid ${String(order) === '1' ? '#d97706' : String(order) === '2' ? '#db2777' : '#2563eb'}`, padding: '12px 16px', margin: 0 }}>
                            <div className="stat-el-info">
                              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
                                <strong style={{ fontSize: '13.5px' }}>{el.nombre}</strong>
                                {tempCount > 0 && (
                                  <span style={{
                                    backgroundColor: 'rgba(245, 158, 11, 0.15)',
                                    border: '1px solid #f59e0b',
                                    color: '#fbbf24',
                                    padding: '1px 6px',
                                    borderRadius: '4px',
                                    fontSize: '9.5px',
                                    fontWeight: 'bold',
                                    marginLeft: '8px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px'
                                  }}>
                                    <Clock size={10} /> {tempCount} reservado(s) temp.
                                  </span>
                                )}
                              </div>
                              <span className="stat-el-sub" style={{ fontSize: '11px', marginTop: '2px' }}>
                                {el.horario_nombre || `Horario ${order}`} | Área {el.area_codigo || 'A'} | {el.profesor || el.docente || 'Docente UTP'}
                              </span>
                            </div>

                            <div className="stat-el-progress-col" style={{ width: '100%', gap: '10px', marginTop: '8px' }}>
                              <div className="stat-progress-bar-container" style={{ height: '8px' }}>
                                <div className={`stat-progress-bar ${livePercent >= 100 ? 'full' : ''}`} style={{ width: `${livePercent}%` }} />
                              </div>
                              <span className="stat-percent-text" style={{ fontSize: '11px', minWidth: '105px' }}>
                                {el.cupos_ocupados} firmes {tempCount > 0 ? `+ ${tempCount} temp ` : ''}/ {el.cupos_maximos} ({livePercent}%)
                              </span>
                            </div>

                            {activeTempForEl.length > 0 && (
                              <div style={{
                                fontSize: '10px',
                                color: '#9ca3af',
                                marginTop: '8px',
                                padding: '6px 8px',
                                borderRadius: '4px',
                                backgroundColor: 'rgba(255, 255, 255, 0.02)',
                                borderLeft: '2px solid #f59e0b',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '2px'
                              }}>
                                <strong style={{ color: 'var(--text-secondary)' }}>Reservas activas (expiración):</strong>
                                {activeTempForEl.map(r => {
                                  const studentObj = students.find(s => s.id === r.alumno_id);
                                  const studentName = studentObj ? studentObj.nombre_completo : 'Estudiante';
                                  const secondsLeft = Math.max(0, Math.round((new Date(r.expires_at).getTime() - Date.now()) / 1000));
                                  const mins = Math.floor(secondsLeft / 60);
                                  const secs = secondsLeft % 60;
                                  const expiryFormatted = secondsLeft > 0 ? `${mins}:${String(secs).padStart(2, '0')}` : 'expirado';
                                  return (
                                    <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <span>• {studentName}</span>
                                      <span style={{ color: '#fbbf24', fontWeight: 'bold' }}>{expiryFormatted}</span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        {/* SECCIÓN 2: POSTULACIONES */}
        {activeTab === 'postulaciones' && (
          <div className="admin-tab-content animate-fadeIn">
            <div className="admin-section-card">
              <div className="card-filter-row">
                <h2>Récord de Postulaciones Registradas</h2>
                <div className="filters-wrapper">
                  <div className="search-box">
                    <Search size={16} />
                    <input
                      type="text"
                      placeholder="Buscar por nombre, RUT o correo..."
                      value={postulacionesTableSearchQuery}
                      onChange={(e) => setPostulacionesTableSearchQuery(e.target.value)}
                      style={{ width: '220px' }}
                    />
                  </div>
                </div>
              </div>

              <div className="table-responsive">
                <table className="laap-admin-table">
                  <thead>
                    <tr>
                      <th>Estudiante</th>
                      <th>Curso</th>
                      <th>Asignatura</th>
                      <th>Horario</th>
                      <th>Área</th>
                      <th>Fecha de Registro</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {postulaciones.length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center', padding: '24px' }}>No hay registros disponibles.</td>
                      </tr>
                    ) : (
                      postulaciones
                        .filter(p => {
                          const query = postulacionesTableSearchQuery.trim().toLowerCase();
                          if (!query) return true;
                          const name = getAlumnoName(p.alumno_id).toLowerCase();
                          const rut = getAlumnoRut(p.alumno_id).toLowerCase();
                          const email = getAlumnoEmail(p.alumno_id).toLowerCase();
                          return name.includes(query) || rut.includes(query) || email.includes(query);
                        })
                        .map(p => {
                          const blockColor = String(p.horario_id) === '1' ? '#fff6db' : String(p.horario_id) === '2' ? '#f7e7ef' : '#e8f1fb';
                          const matchedElective = electives.find(e => e.id === p.electivo_id) || {};
                          return (
                            <tr key={p.id} style={{ backgroundColor: blockColor }}>
                              <td>
                                <strong>{getAlumnoName(p.alumno_id)}</strong><br />
                                <small style={{ display: 'block', color: 'var(--text-secondary)' }}>{getAlumnoEmail(p.alumno_id)}</small>
                                <small style={{ fontFamily: 'monospace', color: 'var(--text-secondary)', fontWeight: 'bold' }}>RUT: {getAlumnoRut(p.alumno_id)}</small>
                              </td>
                              <td>{getAlumnoCurso(p.alumno_id)}</td>
                              <td>{getElectiveName(p.electivo_id)}</td>
                              <td>{getScheduleName(p.horario_id)}</td>
                              <td>
                                <span className={`area-badge area-${matchedElective.area_id || 'A'}`}>
                                  Área {getAreaCode(matchedElective.area_id || 'A')}
                                </span>
                              </td>
                              <td>{formatChileanTime(p.created_at)}</td>
                              <td>
                                <div style={{ display: 'flex', gap: '6px' }}>
                                  <button
                                    className="btn-table-edit"
                                    onClick={() => handleOpenEditPostulacionModal(p)}
                                    title="Modificar asignatura de esta postulación"
                                    style={{ padding: '4px 8px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px', height: '28px', margin: 0 }}
                                  >
                                    <Edit3 size={12} />
                                    <span>Editar</span>
                                  </button>
                                  <button
                                    className="btn-table-danger"
                                    onClick={() => handleDeletePostulacion(p)}
                                    title="Liberar selección completa de este alumno"
                                    style={{ padding: '4px 8px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px', height: '28px', margin: 0 }}
                                  >
                                    <Trash2 size={12} />
                                    <span>Liberar</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SECCIÓN 3: LISTAS DE ESPERA */}
        {activeTab === 'lista_espera' && (
          <div className="admin-tab-content animate-fadeIn">
            <div className="admin-section-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                <div>
                  <h2>Alumnos Registrados en Lista de Espera</h2>
                  <p style={{ margin: 0 }}>
                    Seguimiento de estudiantes en cola de espera por falta de vacante.
                    {waitlistLevelFilter !== '3M' && (
                      <span style={{ display: 'block', marginTop: '4px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                        <strong>Regla 4° Medio:</strong> {waitlist4MSortMode === 'inscripcion'
                          ? 'Ordenados por horario de inscripción en electivos (sin inscripción quedan al final por su hora de espera). Los datos originales permanecen respaldados.'
                          : 'Mostrando orden original de respaldo (hora de ingreso a lista de espera).'}
                      </span>
                    )}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    className="laap-btn-success"
                    onClick={handleExportWaitlist4MBackup}
                    title="Descarga un Excel con el orden nuevo y el respaldo original de las listas de espera de 4° Medio"
                    style={{ height: '37px', padding: '0 14px', margin: 0, display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#0d9488', borderColor: '#0d9488' }}
                  >
                    <FileSpreadsheet size={16} />
                    <span>Respaldo 4°M</span>
                  </button>
                  <button
                    className="laap-btn-primary"
                    onClick={() => {
                      setWaitlistSearchQuery('');
                      setManualWaitlistStudent(null);
                      setShowManualWaitlistModal(true);
                    }}
                    style={{ height: '37px', padding: '0 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Clock size={16} />
                    <span>+ Añadir a Espera</span>
                  </button>
                </div>
              </div>

              <div style={{
                display: 'flex',
                gap: '16px',
                flexWrap: 'wrap',
                alignItems: 'center',
                backgroundColor: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '8px',
                padding: '12px 16px',
                marginBottom: '20px',
                marginTop: '16px'
              }}>
                <div className="search-box">
                  <Search size={16} />
                  <input
                    type="text"
                    placeholder="Buscar por nombre, RUT o correo..."
                    value={waitlistTableSearchQuery}
                    onChange={(e) => setWaitlistTableSearchQuery(e.target.value)}
                    style={{ width: '220px' }}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <label htmlFor="waitlistLevelFilter" style={{ fontWeight: 'bold', fontSize: '13px', color: 'var(--text-secondary)' }}>Nivel:</label>
                  <select
                    id="waitlistLevelFilter"
                    value={waitlistLevelFilter}
                    onChange={(e) => setWaitlistLevelFilter(e.target.value)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      fontSize: '13px',
                      fontWeight: 'bold',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="all">Todos</option>
                    <option value="3M">3° Medio (Para actuales 2dos)</option>
                    <option value="4M">4° Medio (Para actuales 3ros)</option>
                  </select>
                </div>

                {waitlistLevelFilter !== '3M' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <label htmlFor="waitlist4MSortMode" style={{ fontWeight: 'bold', fontSize: '13px', color: 'var(--text-secondary)' }}>Orden 4°M:</label>
                    <select
                      id="waitlist4MSortMode"
                      value={waitlist4MSortMode}
                      onChange={(e) => setWaitlist4MSortMode(e.target.value)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '6px',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        fontSize: '13px',
                        fontWeight: 'bold',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="inscripcion">Por inscripción electivos (Activo)</option>
                      <option value="original">Orden original espera (Respaldo)</option>
                    </select>
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <label htmlFor="waitlistFilter" style={{ fontWeight: 'bold', fontSize: '13px', color: 'var(--text-secondary)' }}>Filtrar por Asignatura:</label>
                  <select
                    id="waitlistFilter"
                    value={waitlistFilter}
                    onChange={(e) => setWaitlistFilter(e.target.value)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      fontSize: '13px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      width: '380px'
                    }}
                  >
                    <option value="all">Ver todas las asignaturas</option>
                    {(() => {
                      const sorted = [...electives].sort((a, b) => {
                        // 1. Nivel Destino (3M primero)
                        if (a.nivel_destino !== b.nivel_destino) return a.nivel_destino.localeCompare(b.nivel_destino);
                        // 2. Horario (orden)
                        const hA = horarios.find(h => String(h.id) === String(a.horario_id))?.orden || 0;
                        const hB = horarios.find(h => String(h.id) === String(b.horario_id))?.orden || 0;
                        if (hA !== hB) return hA - hB;
                        // 3. Area
                        const areaA = areas.find(ar => ar.id === a.area_id)?.nombre || '';
                        const areaB = areas.find(ar => ar.id === b.area_id)?.nombre || '';
                        if (areaA.localeCompare(areaB) !== 0) return areaA.localeCompare(areaB);
                        // 4. Nombre
                        return a.nombre.localeCompare(b.nombre);
                      });
                      
                      const renderGroup = (nivel) => {
                        const items = sorted
                          .filter(e => e.nivel_destino === nivel)
                          .filter(e => waitlist.some(w => String(w.electivo_id) === String(e.id)));
                        
                        if (items.length === 0) return null;

                        return items.map(el => {
                          const hor = horarios.find(h => String(h.id) === String(el.horario_id));
                          const hName = hor ? hor.nombre : `H${el.horario_id}`;
                          const areaCode = getAreaCode(el.area_id);
                          return (
                            <option key={el.id} value={el.id}>
                              [{hName} - Área {areaCode}] {el.nombre}
                            </option>
                          );
                        });
                      };

                      const group3M = renderGroup('3M');
                      const group4M = renderGroup('4M');

                      return (
                        <>
                          {(waitlistLevelFilter === 'all' || waitlistLevelFilter === '3M') && group3M && (
                            <optgroup label="Asignaturas 3° Medio">
                              {group3M}
                            </optgroup>
                          )}
                          {(waitlistLevelFilter === 'all' || waitlistLevelFilter === '4M') && group4M && (
                            <optgroup label="Asignaturas 4° Medio">
                              {group4M}
                            </optgroup>
                          )}
                        </>
                      );
                    })()}
                  </select>
                </div>
              </div>

              <div className="table-responsive">
                <table className="laap-admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: '44px', textAlign: 'center' }}>#</th>
                      <th>Estudiante</th>
                      <th>Curso</th>
                      <th>Asignatura Solicitada</th>
                      <th>Horario</th>
                      <th>Fecha de Inscripción</th>
                      <th>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      let filteredWaitlist = waitlist;
                      
                      // 1. Filtrar por Nivel de Destino del Electivo
                      if (waitlistLevelFilter !== 'all') {
                        filteredWaitlist = filteredWaitlist.filter(w => {
                          const matchedElective = electives.find(e => e.id === w.electivo_id);
                          return matchedElective && matchedElective.nivel_destino === waitlistLevelFilter;
                        });
                      }
                      
                      // 2. Filtrar por Asignatura Específica
                      if (waitlistFilter !== 'all') {
                        filteredWaitlist = filteredWaitlist.filter(w => String(w.electivo_id) === String(waitlistFilter));
                      }

                      // 3. Filtrar por Búsqueda de Texto
                      if (waitlistTableSearchQuery) {
                        const query = waitlistTableSearchQuery.trim().toLowerCase();
                        filteredWaitlist = filteredWaitlist.filter(w => {
                          const name = getAlumnoName(w.alumno_id).toLowerCase();
                          const rut = getAlumnoRut(w.alumno_id).toLowerCase();
                          const email = getAlumnoEmail(w.alumno_id).toLowerCase();
                          return name.includes(query) || rut.includes(query) || email.includes(query);
                        });
                      }

                      // 4. Ordenar (4° Medio usa orden de inscripción en electivos salvo que se active el respaldo original; 3° Medio no cambia)
                      filteredWaitlist = sortWaitlistItems(filteredWaitlist, waitlist4MSortMode === 'original');

                      if (filteredWaitlist.length === 0) {
                        return (
                          <tr>
                            <td colSpan="7" style={{ textAlign: 'center', padding: '24px' }}>No hay registros disponibles.</td>
                          </tr>
                        );
                      }
                      return filteredWaitlist.map((w, idx) => {
                        const matchedElective = electives.find(e => e.id === w.electivo_id) || {};
                        const is4M = matchedElective.nivel_destino === '4M';
                        const targetHorarioId = matchedElective.horario_id;
                        const studentInscriptionDate = is4M ? getStudentInscriptionDate(w.alumno_id) : null;
                        
                        // Buscar la postulación actual del alumno en ese horario
                        const currentPostulacion = postulaciones.find(p => p.alumno_id === w.alumno_id && String(p.horario_id) === String(targetHorarioId));
                        let currentElectiveName = "Ninguno (No postulado aún)";
                        let currentElectiveArea = "";
                        if (currentPostulacion) {
                          const ce = electives.find(e => e.id === currentPostulacion.electivo_id);
                          if (ce) {
                            currentElectiveName = ce.nombre;
                            currentElectiveArea = getAreaCode(ce.area_id);
                          }
                        }
                        const matchedElectiveArea = getAreaCode(matchedElective.area_id);

                        return (
                          <tr key={w.id}>
                            <td style={{ textAlign: 'center', fontWeight: 'bold', color: 'var(--text-secondary)' }}>
                              {idx + 1}
                            </td>
                            <td>
                              <strong>{getAlumnoName(w.alumno_id)}</strong><br />
                              <small style={{ display: 'block', color: 'var(--text-secondary)' }}>{getAlumnoEmail(w.alumno_id)}</small>
                              <small style={{ fontFamily: 'monospace', color: 'var(--text-secondary)', fontWeight: 'bold' }}>RUT: {getAlumnoRut(w.alumno_id)}</small>
                            </td>
                            <td>{getAlumnoCurso(w.alumno_id)}</td>
                            <td><strong>{getElectiveName(w.electivo_id)}</strong></td>
                            <td>{getScheduleName(targetHorarioId || 1)}</td>
                            <td>
                              {is4M && waitlist4MSortMode === 'inscripcion' ? (
                                studentInscriptionDate ? (
                                  <div>
                                    <div style={{ fontWeight: '600' }}>{formatChileanTime(studentInscriptionDate)}</div>
                                    <small style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '11px' }}>
                                      Espera orig.: {formatChileanTime(w.created_at)}
                                    </small>
                                  </div>
                                ) : (
                                  <div>
                                    <div style={{ fontWeight: '600' }}>{formatChileanTime(w.created_at)}</div>
                                    <small style={{ display: 'block', color: '#d97706', fontSize: '11px', fontWeight: '600' }}>
                                      Sin inscripción (horario espera)
                                    </small>
                                  </div>
                                )
                              ) : (
                                <div>
                                  <div>{formatChileanTime(w.created_at)}</div>
                                  {is4M && studentInscriptionDate && (
                                    <small style={{ display: 'block', color: 'var(--text-secondary)', fontSize: '11px' }}>
                                      Inscripción: {formatChileanTime(studentInscriptionDate)}
                                    </small>
                                  )}
                                </div>
                              )}
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                <button
                                  className="btn-table-action"
                                  onClick={() => {
                                    console.log("CLICK EN ASIGNAR CUPO", w);
                                    try {
                                      setWaitlistAssignData({
                                        waitlist_id: w.id,
                                        alumno_id: w.alumno_id,
                                        alumno_nombre: getAlumnoName(w.alumno_id),
                                        horario_id: targetHorarioId,
                                        horario_nombre: getScheduleName(targetHorarioId || 1),
                                        nuevo_electivo_id: w.electivo_id,
                                        nuevo_electivo_nombre: getElectiveName(w.electivo_id),
                                        nuevo_electivo_area: matchedElectiveArea,
                                        electivo_actual_nombre: currentElectiveName,
                                        electivo_actual_area: currentElectiveArea
                                      });
                                      setShowWaitlistModal(true);
                                    } catch (err) {
                                      console.error("Error al setear datos:", err);
                                      alert("Error interno al preparar datos: " + err.message);
                                    }
                                  }}
                                  style={{ backgroundColor: '#2563eb', color: 'white', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.85rem' }}
                                >
                                  Asignar Cupo
                                </button>
                                <button
                                  className="btn-table-danger"
                                  onClick={async () => {
                                    if (window.confirm("¿Retirar de la lista de espera?")) {
                                      const { error } = await supabase.from('lista_espera').delete().eq('id', w.id);
                                      if (error) {
                                        alert("Error: " + error.message);
                                      } else {
                                        showToast("Retirado correctamente.", "success");
                                        await fetchAdminData(false);
                                      }
                                    }
                                  }}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SECCIÓN 4A: GESTIONAR ELECTIVOS 3° MEDIO */}
        {activeTab === 'electivos_3m' && (
          <div className="admin-tab-content animate-fadeIn">
            <div className="admin-section-card">
              <div className="card-filter-row">
                <h2>Catálogo de Asignaturas Electivas - 3° Medio (Nivel Destino: 3M)</h2>
                <button className="laap-btn-primary" onClick={() => openCreateModal('3M')}>
                  <Plus size={16} />
                  <span>Nuevo Electivo 3M</span>
                </button>
              </div>

              <div className="table-responsive">
                <table className="laap-admin-table">
                  <thead>
                    <tr>
                      <th onClick={() => handleSortElectivos('nombre')} style={{ cursor: 'pointer', userSelect: 'none' }}>Electivo {renderSortIcon('nombre')}</th>
                      <th onClick={() => handleSortElectivos('docente')} style={{ cursor: 'pointer', userSelect: 'none' }}>Profesor/Docente {renderSortIcon('docente')}</th>
                      <th onClick={() => handleSortElectivos('horario')} style={{ cursor: 'pointer', userSelect: 'none' }}>Horario {renderSortIcon('horario')}</th>
                      <th onClick={() => handleSortElectivos('area')} style={{ cursor: 'pointer', userSelect: 'none' }}>Área {renderSortIcon('area')}</th>
                      <th onClick={() => handleSortElectivos('cupos_maximos')} style={{ cursor: 'pointer', userSelect: 'none' }}>Capacidad {renderSortIcon('cupos_maximos')}</th>
                      <th onClick={() => handleSortElectivos('inscritos')} style={{ cursor: 'pointer', userSelect: 'none' }}>Inscritos {renderSortIcon('inscritos')}</th>
                      <th onClick={() => handleSortElectivos('vacantes')} style={{ cursor: 'pointer', userSelect: 'none' }}>Vacantes {renderSortIcon('vacantes')}</th>
                      <th onClick={() => handleSortElectivos('espera')} style={{ cursor: 'pointer', userSelect: 'none' }}>En Espera {renderSortIcon('espera')}</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {electives.filter(e => e.nivel_destino === '3M').length === 0 ? (
                      <tr>
                        <td colSpan="8" style={{ textAlign: 'center', padding: '24px' }}>No hay registros para 3° Medio.</td>
                      </tr>
                    ) : (
                      getSortedElectives(electives.filter(e => e.nivel_destino === '3M'))
                        .map(el => {
                          const cupoDetail = cupos.find(c => c.electivo_id === el.id || c.id === el.id) || {};
                          const cuposOcupados = cupoDetail.cupos_ocupados || 0;
                          const cuposDisponibles = cupoDetail.cupos_disponibles !== undefined ? cupoDetail.cupos_disponibles : el.cupos_maximos;
                          return (
                            <tr key={el.id}>
                              <td>
                                <strong>{el.nombre}</strong>
                                <small style={{ color: 'var(--text-secondary)', display: 'block', marginTop: '4px' }}>{el.descripcion?.substring(0, 70)}...</small>
                              </td>
                              <td>{el.docente || 'Docente UTP'}</td>
                              <td>{getScheduleName(el.horario_id)}</td>
                              <td>
                                <span className={`area-badge area-${el.area_id}`}>
                                  Área {getAreaCode(el.area_id)}
                                </span>
                              </td>
                              <td>{el.cupos_maximos}</td>
                              <td>{cuposOcupados}</td>
                              <td>
                                <span className={`vacantes-badge ${cuposDisponibles <= 0 ? 'zero' : ''}`}>
                                  {cuposDisponibles}
                                </span>
                              </td>
                              <td>
                                <span className={`vacantes-badge ${waitlist.filter(w => w.electivo_id === el.id).length > 0 ? 'zero' : ''}`} style={waitlist.filter(w => w.electivo_id === el.id).length > 0 ? {backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444'} : {backgroundColor: 'rgba(243, 244, 246, 0.8)', color: '#9ca3af', border: 'none'}}>
                                  {waitlist.filter(w => w.electivo_id === el.id).length}
                                </span>
                              </td>
                              <td>
                                <div className="btn-actions-group">
                                  <button className="btn-table-edit" onClick={() => openEditModal(el)}>
                                    <Edit3 size={14} />
                                  </button>
                                  <button className="btn-table-danger" onClick={() => handleDeleteElective(el.id)}>
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SECCIÓN 4B: GESTIONAR ELECTIVOS 4° MEDIO */}
        {activeTab === 'electivos_4m' && (
          <div className="admin-tab-content animate-fadeIn">
            <div className="admin-section-card">
              <div className="card-filter-row">
                <h2>Catálogo de Asignaturas Electivas - 4° Medio (Nivel Destino: 4M)</h2>
                <button className="laap-btn-primary" onClick={() => openCreateModal('4M')}>
                  <Plus size={16} />
                  <span>Nuevo Electivo 4M</span>
                </button>
              </div>

              <div className="table-responsive">
                <table className="laap-admin-table">
                  <thead>
                    <tr>
                      <th onClick={() => handleSortElectivos('nombre')} style={{ cursor: 'pointer', userSelect: 'none' }}>Electivo {renderSortIcon('nombre')}</th>
                      <th onClick={() => handleSortElectivos('docente')} style={{ cursor: 'pointer', userSelect: 'none' }}>Profesor/Docente {renderSortIcon('docente')}</th>
                      <th onClick={() => handleSortElectivos('horario')} style={{ cursor: 'pointer', userSelect: 'none' }}>Horario {renderSortIcon('horario')}</th>
                      <th onClick={() => handleSortElectivos('area')} style={{ cursor: 'pointer', userSelect: 'none' }}>Área {renderSortIcon('area')}</th>
                      <th onClick={() => handleSortElectivos('cupos_maximos')} style={{ cursor: 'pointer', userSelect: 'none' }}>Capacidad {renderSortIcon('cupos_maximos')}</th>
                      <th onClick={() => handleSortElectivos('inscritos')} style={{ cursor: 'pointer', userSelect: 'none' }}>Inscritos {renderSortIcon('inscritos')}</th>
                      <th onClick={() => handleSortElectivos('vacantes')} style={{ cursor: 'pointer', userSelect: 'none' }}>Vacantes {renderSortIcon('vacantes')}</th>
                      <th onClick={() => handleSortElectivos('espera')} style={{ cursor: 'pointer', userSelect: 'none' }}>En Espera {renderSortIcon('espera')}</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {electives.filter(e => e.nivel_destino === '4M').length === 0 ? (
                      <tr>
                        <td colSpan="8" style={{ textAlign: 'center', padding: '24px' }}>No hay registros para 4° Medio.</td>
                      </tr>
                    ) : (
                      getSortedElectives(electives.filter(e => e.nivel_destino === '4M'))
                        .map(el => {
                          const cupoDetail = cupos.find(c => c.electivo_id === el.id || c.id === el.id) || {};
                          const cuposOcupados = cupoDetail.cupos_ocupados || 0;
                          const cuposDisponibles = cupoDetail.cupos_disponibles !== undefined ? cupoDetail.cupos_disponibles : el.cupos_maximos;
                          return (
                            <tr key={el.id}>
                              <td>
                                <strong>{el.nombre}</strong>
                                <small style={{ color: 'var(--text-secondary)', display: 'block', marginTop: '4px' }}>{el.descripcion?.substring(0, 70)}...</small>
                              </td>
                              <td>{el.docente || 'Docente UTP'}</td>
                              <td>{getScheduleName(el.horario_id)}</td>
                              <td>
                                <span className={`area-badge area-${el.area_id}`}>
                                  Área {getAreaCode(el.area_id)}
                                </span>
                              </td>
                              <td>{el.cupos_maximos}</td>
                              <td>{cuposOcupados}</td>
                              <td>
                                <span className={`vacantes-badge ${cuposDisponibles <= 0 ? 'zero' : ''}`}>
                                  {cuposDisponibles}
                                </span>
                              </td>
                              <td>
                                <span className={`vacantes-badge ${waitlist.filter(w => w.electivo_id === el.id).length > 0 ? 'zero' : ''}`} style={waitlist.filter(w => w.electivo_id === el.id).length > 0 ? {backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444'} : {backgroundColor: 'rgba(243, 244, 246, 0.8)', color: '#9ca3af', border: 'none'}}>
                                  {waitlist.filter(w => w.electivo_id === el.id).length}
                                </span>
                              </td>
                              <td>
                                <div className="btn-actions-group">
                                  <button className="btn-table-edit" onClick={() => openEditModal(el)}>
                                    <Edit3 size={14} />
                                  </button>
                                  <button className="btn-table-danger" onClick={() => handleDeleteElective(el.id)}>
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'alumnos' && (() => {
          const uniqueCursos = Array.from(new Set(students.map(s => s.curso_actual).filter(Boolean))).sort();
          const sortedHorarios = [...horarios].sort((a, b) => a.orden - b.orden);

          const filteredStudents = students.filter(st => {
            const query = rosterSearchQuery.trim().toLowerCase();
            const matchesSearch = !query ||
              (st.nombre_completo || '').toLowerCase().includes(query) ||
              (st.rut || '').toLowerCase().includes(query) ||
              (st.correo || '').toLowerCase().includes(query);
            const matchesCurso = rosterCursoFilter === 'all' || st.curso_actual === rosterCursoFilter;

            const stPosts = postulaciones.filter(p => p.alumno_id === st.id);
            const matchesH1 = rosterHorario1Filter === 'all' || stPosts.some(p => String(p.electivo_id) === String(rosterHorario1Filter));
            const matchesH2 = rosterHorario2Filter === 'all' || stPosts.some(p => String(p.electivo_id) === String(rosterHorario2Filter));
            const matchesH3 = rosterHorario3Filter === 'all' || stPosts.some(p => String(p.electivo_id) === String(rosterHorario3Filter));

            return matchesSearch && matchesCurso && matchesH1 && matchesH2 && matchesH3;
          });

          return (
            <div className="admin-tab-content animate-fadeIn">
              <div className="admin-section-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h2>Roster General de Estudiantes</h2>
                    <p>Visualización del estado de postulación por cada estudiante registrado en la matrícula.</p>
                  </div>
                  <button
                    className="laap-btn-warning"
                    onClick={handleReenviarCorreosMasivos}
                    style={{ fontSize: '0.85rem', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}
                    title="Reenviar comprobante a todos los alumnos con estado de correo 'error'"
                  >
                    <Mail size={16} /> Reenviar Correos Fallidos
                  </button>
                </div>

                {/* Filtros de Roster */}
                <div style={{
                  display: 'flex',
                  gap: '16px',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  backgroundColor: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '8px',
                  padding: '12px 16px',
                  marginBottom: '20px'
                }}>
                  {/* Caja de Búsqueda */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    backgroundColor: 'rgba(0, 0, 0, 0.2)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '6px',
                    padding: '6px 12px',
                    flex: 1,
                    minWidth: '240px'
                  }}>
                    <Search size={16} style={{ color: '#9ca3af' }} />
                    <input
                      type="text"
                      placeholder="Buscar alumno por nombre, RUT o correo..."
                      value={rosterSearchQuery}
                      onChange={(e) => setRosterSearchQuery(e.target.value)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'white',
                        outline: 'none',
                        width: '100%',
                        fontSize: '13px'
                      }}
                    />
                  </div>

                  {/* Filtro de Curso */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#9ca3af' }}>Curso:</span>
                    <select
                      value={rosterCursoFilter}
                      onChange={(e) => setRosterCursoFilter(e.target.value)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '6px',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        backgroundColor: 'rgba(0, 0, 0, 0.2)',
                        color: 'white',
                        fontSize: '13px',
                        fontWeight: 'bold',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="all" style={{ backgroundColor: '#1f2937' }}>Todos los Cursos</option>
                      {uniqueCursos.map(curso => (
                        <option key={curso} value={curso} style={{ backgroundColor: '#1f2937' }}>{curso}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="table-responsive">
                  <table className="laap-admin-table roster-table" style={{ tableLayout: 'fixed', width: '100%', minWidth: '1020px' }}>
                    <colgroup>
                      <col style={{ width: '135px' }} />
                      <col style={{ width: '175px' }} />
                      <col style={{ width: '55px' }} />
                      <col style={{ width: '110px' }} />
                      <col style={{ width: '110px' }} />
                      {sortedHorarios.map(h => (
                        <col key={h.id} style={{ width: '105px' }} />
                      ))}
                      {sortedHorarios.length === 0 && (
                        <>
                          <col style={{ width: '105px' }} />
                          <col style={{ width: '105px' }} />
                          <col style={{ width: '105px' }} />
                        </>
                      )}
                      <col style={{ width: '130px' }} />
                    </colgroup>
                    <thead>
                      <tr>
                        <th>Estudiante</th>
                        <th>Correo</th>
                        <th>Curso</th>
                        <th>Modalidad</th>
                        <th>Estado Formulario</th>
                        {sortedHorarios.map((h, idx) => {
                          const filterValue = idx === 0 ? rosterHorario1Filter : idx === 1 ? rosterHorario2Filter : rosterHorario3Filter;
                          const setFilter = idx === 0 ? setRosterHorario1Filter : idx === 1 ? setRosterHorario2Filter : setRosterHorario3Filter;
                          const electivesForHorario = electives.filter(e => e.horario_id === h.id);

                          return (
                            <th key={h.id} style={{ verticalAlign: 'top', paddingTop: '12px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                <span style={{ textAlign: 'center' }}>{h.nombre}</span>
                                <select
                                  value={filterValue}
                                  onChange={(e) => setFilter(e.target.value)}
                                  style={{
                                    padding: '4px 6px',
                                    borderRadius: '4px',
                                    border: '1px solid rgba(255, 255, 255, 0.15)',
                                    backgroundColor: 'rgba(0, 0, 0, 0.05)',
                                    color: 'var(--text-primary)',
                                    fontSize: '11px',
                                    fontWeight: 'normal',
                                    cursor: 'pointer',
                                    width: '100%',
                                    textOverflow: 'ellipsis'
                                  }}
                                >
                                  <option value="all">Cualquiera</option>
                                  {electivesForHorario.map(el => (
                                    <option key={el.id} value={el.id} style={{ backgroundColor: '#1f2937', color: 'white' }}>
                                      {el.nombre}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </th>
                          );
                        })}
                        {sortedHorarios.length === 0 && (
                          <>
                            <th>Horario 1</th>
                            <th>Horario 2</th>
                            <th>Horario 3</th>
                          </>
                        )}
                        <th style={{ verticalAlign: 'top', paddingTop: '12px' }}>Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStudents.length === 0 ? (
                        <tr>
                          <td colSpan="9" style={{ textAlign: 'center', padding: '24px' }}>No se encontraron alumnos que coincidan con la búsqueda.</td>
                        </tr>
                      ) : (
                        filteredStudents.map(st => {
                          const stPosts = postulaciones.filter(p => p.alumno_id === st.id);
                          
                          // Obtener modalidad cargada del alumno
                          const stModRecord = eleccionesModalidad.find(m => m.alumno_id === st.id);
                          const studentModality = stModRecord ? stModRecord.modalidad : null;
                          const isTP = studentModality === 'tecnico_profesional_gastronomia';
                          const isCH = studentModality === 'cientifico_humanista';
                          
                          // El proceso está finalizado/bloqueado si seleccionó TP o si tiene sus electivos seleccionados (CH completo)
                          const hasSubmitted = isTP || stPosts.length > 0;
                          const hasAnyRegistration = studentModality || stPosts.length > 0;

                          return (
                            <tr key={st.id}>
                              <td>
                                <strong style={{ fontSize: '11.5px', display: 'block', lineHeight: '1.25' }}>{formatNombre(st.nombre_completo)}</strong>
                                <span style={{ fontSize: '10px', color: '#9ca3af', fontFamily: 'monospace', display: 'block', marginTop: '2px' }}>RUT: {st.rut || 'No registrado'}</span>
                              </td>
                              <td>
                                <div style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', fontSize: '11px', fontWeight: '500' }} title={st.correo}>
                                  {st.correo}
                                </div>
                                {(st.correo_apoderado_1 || st.correo_apoderado_2) && (
                                  <div style={{ fontSize: '9.5px', color: '#60a5fa', marginTop: '4px', lineHeight: '1.2', display: 'flex', alignItems: 'center', gap: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={`Apoderados: ${st.correo_apoderado_1 || '—'} / ${st.correo_apoderado_2 || '—'}`}>
                                    <span>👨‍👩‍👦</span>
                                    <span>
                                      {st.correo_apoderado_1 || '—'}
                                      {st.correo_apoderado_2 ? ` / ${st.correo_apoderado_2}` : ''}
                                    </span>
                                  </div>
                                )}
                              </td>
                              <td style={{ fontSize: '11px', textAlign: 'center', fontWeight: '600' }}>{st.curso_actual || '3° Medio'}</td>
                              <td>
                                {isTP ? (
                                  <span className="role-badge admin" style={{ fontSize: '9.5px', fontWeight: 'bold', padding: '2px 5px', whiteSpace: 'nowrap' }}>
                                    TP (Gastronomía)
                                  </span>
                                ) : isCH ? (
                                  <span className="role-badge" style={{ fontSize: '9.5px', fontWeight: 'bold', padding: '2px 5px', backgroundColor: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', whiteSpace: 'nowrap' }}>
                                    C. Humanista
                                  </span>
                                ) : (
                                  <span style={{ color: 'var(--text-secondary)', fontSize: '9.5px', fontStyle: 'italic', whiteSpace: 'nowrap' }}>
                                    Sin Declarar
                                  </span>
                                )}
                              </td>
                              <td>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                  {isTP ? (
                                    <span className="status-pill available" style={{ display: 'inline-flex', padding: '2px 5px', fontSize: '9.5px', backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#34d399', width: 'fit-content' }}>
                                      Finalizado (TP)
                                    </span>
                                  ) : hasSubmitted ? (
                                    <span className="status-pill available" style={{ display: 'inline-flex', padding: '2px 5px', fontSize: '9.5px', width: 'fit-content' }}>
                                      Listo (CH)
                                    </span>
                                  ) : isCH ? (
                                    <span className="status-pill full" style={{ display: 'inline-flex', padding: '2px 5px', fontSize: '9.5px', backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24', width: 'fit-content' }}>
                                      En Sel. CH
                                    </span>
                                  ) : (
                                    <span className="status-pill full" style={{ display: 'inline-flex', padding: '2px 5px', fontSize: '9.5px', width: 'fit-content' }}>
                                      Pendiente
                                    </span>
                                  )}
                                  
                                  {hasSubmitted && (
                                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', marginTop: '3px' }}>
                                      {st.estado_correo === 'enviado' ? (
                                        <span className="status-pill available" style={{ fontSize: '9px', padding: '1px 4px', fontWeight: 'bold', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#34d399', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                                          📧 Enviado
                                        </span>
                                      ) : st.estado_correo === 'error' ? (
                                        <>
                                          <span className="status-pill full" style={{ fontSize: '9px', padding: '1px 4px', fontWeight: 'bold', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                                            📧 Error
                                          </span>
                                          <button 
                                            onClick={() => handleReenviarCorreo(st)}
                                            style={{ 
                                              background: 'none', 
                                              border: '1px solid #d1d5db', 
                                              borderRadius: '4px', 
                                              padding: '1px 4px', 
                                              cursor: 'pointer',
                                              fontSize: '9px',
                                              color: '#4b5563'
                                            }}
                                            title="Reintentar envío de correo"
                                          >
                                            🔄 Reenviar
                                          </button>
                                        </>
                                      ) : (
                                        <span className="status-pill full" style={{ fontSize: '9px', padding: '1px 4px', fontWeight: 'bold', backgroundColor: 'rgba(156, 163, 175, 0.1)', color: '#9ca3af', border: '1px solid rgba(156, 163, 175, 0.2)' }}>
                                          📧 Pend.
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </td>
                              {sortedHorarios.map(h => {
                                const post = stPosts.find(p => String(p.horario_id) === String(h.id));
                                const electiveName = post ? getElectiveName(post.electivo_id) : '—';
                                return (
                                  <td key={h.id}>
                                    <div style={{ maxWidth: '98px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={electiveName}>
                                      {isTP ? (
                                        <span style={{ color: '#10b981', fontWeight: 'bold', fontSize: '9.5px' }}>Exento TP</span>
                                      ) : (
                                        <small style={{ fontWeight: post ? '600' : 'normal', color: post ? 'var(--text-primary)' : 'var(--text-secondary)', fontSize: '10.5px' }}>
                                          {electiveName}
                                        </small>
                                      )}
                                    </div>
                                  </td>
                                );
                              })}
                              {sortedHorarios.length === 0 && (
                                <>
                                  <td>—</td>
                                  <td>—</td>
                                  <td>—</td>
                                </>
                              )}
                              <td>
                                <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                  {hasAnyRegistration ? (
                                    <button
                                      className="btn-table-danger"
                                      onClick={() => handleResetStudentSelections(st)}
                                      title="Reiniciar y liberar proceso del alumno"
                                      style={{ padding: '3px 6px', fontSize: '10px', display: 'flex', alignItems: 'center', gap: '3px', margin: 0, height: '24px' }}
                                    >
                                      <Trash2 size={10} />
                                      <span>Reiniciar</span>
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        setManualInscriptionStudent(st);
                                        setManualInscriptionModalidad('');
                                        setManualInscriptionElectivos({});
                                        setShowManualInscriptionModal(true);
                                      }}
                                      title="Inscribir Manualmente"
                                      style={{ padding: '3px 6px', fontSize: '10px', display: 'flex', alignItems: 'center', gap: '3px', margin: 0, height: '24px', backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '4px', cursor: 'pointer' }}
                                    >
                                      <Plus size={10} />
                                      <span>Inscribir</span>
                                    </button>
                                  )}
                                  
                                  <button
                                    className="btn-table-edit"
                                    onClick={() => handleOpenEditStudentModal(st)}
                                    title="Editar apoderados y ficha"
                                    style={{ padding: '3px 6px', fontSize: '10px', display: 'flex', alignItems: 'center', gap: '3px', margin: 0, height: '24px', backgroundColor: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', border: '1px solid rgba(59, 130, 246, 0.25)' }}
                                  >
                                    <Edit3 size={10} />
                                    <span>Editar</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          );
        })()}

        {activeTab === 'modalidades_tp' && (() => {
          // KPIs
          const totalCH = eleccionesModalidad.filter(m => m.modalidad === 'cientifico_humanista').length;
          const totalTP = eleccionesModalidad.filter(m => m.modalidad === 'tecnico_profesional_gastronomia').length;
          const tpStudentsList = eleccionesModalidad.filter(m => m.modalidad === 'tecnico_profesional_gastronomia');

          const handleExportModalidadTP = () => {
            const exportData = tpStudentsList.map(row => {
              const st = students.find(s => s.id === row.alumno_id) || {};
              const dateStr = formatChileanTime(row.created_at);
              return {
                "RUT": st.rut || '—',
                "Nombre": st.nombre_completo || 'Desconocido',
                "Curso": st.curso_actual || '—',
                "Correo": st.correo || '—',
                "Modalidad": "Técnico Profesional (Gastronomía)",
                "Fecha de Selección": dateStr
              };
            });
            const ws = XLSX.utils.json_to_sheet(exportData);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Nómina TP");
            XLSX.writeFile(wb, "nomina_estudiantes_tp.xlsx");
          };

          return (
            <div className="animate-fadeIn">
              {/* KPIs de Modalidad */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '20px',
                marginBottom: '24px'
              }}>
                <div style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  padding: '20px',
                  boxShadow: 'var(--shadow-subtle)'
                }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 'bold' }}>
                    Científico Humanista
                  </div>
                  <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#3b82f6', marginTop: '8px' }}>
                    {totalCH} <span style={{ fontSize: '14px', fontWeight: 'normal', color: 'var(--text-secondary)' }}>estudiantes</span>
                  </div>
                </div>

                <div style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  padding: '20px',
                  boxShadow: 'var(--shadow-subtle)'
                }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 'bold' }}>
                    TP Gastronomía
                  </div>
                  <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#10b981', marginTop: '8px' }}>
                    {totalTP} <span style={{ fontSize: '14px', fontWeight: 'normal', color: 'var(--text-secondary)' }}>estudiantes</span>
                  </div>
                </div>
              </div>

              {/* Contenedor de la Tabla */}
              <div style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '24px',
                boxShadow: 'var(--shadow-subtle)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                    Listado de Estudiantes TP (Gastronomía)
                  </h3>
                  <button className="laap-btn-primary" onClick={handleExportModalidadTP}>
                    <FileSpreadsheet size={16} />
                    <span>Exportar Nómina TP</span>
                  </button>
                </div>

                <div className="table-responsive">
                  <table className="laap-table">
                    <thead>
                      <tr>
                        <th>Alumno</th>
                        <th>Curso</th>
                        <th>Correo</th>
                        <th>Modalidad</th>
                        <th>Fecha de Selección</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tpStudentsList.length === 0 ? (
                        <tr>
                          <td colSpan="5" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                            No hay registros de modalidad TP registrados aún.
                          </td>
                        </tr>
                      ) : (
                        tpStudentsList.map((row, idx) => {
                          const st = students.find(s => s.id === row.alumno_id) || {};
                          const modLabel = 'Técnico Profesional (Gastronomía)';
                          const badgeColor = 'rgba(16, 185, 129, 0.15)';
                          const badgeText = '#10b981';
                          const dateStr = formatChileanTime(row?.created_at);

                          return (
                            <tr key={row.id || idx}>
                              <td>
                                <strong>{st.nombre_completo || 'Desconocido'}</strong>
                                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontFamily: 'monospace', display: 'block', marginTop: '2px' }}>
                                  RUT: {st.rut || '—'}
                                </span>
                              </td>
                              <td>{st.curso_actual || '—'}</td>
                              <td>{st.correo || '—'}</td>
                              <td>
                                <span style={{
                                  display: 'inline-flex',
                                  padding: '4px 8px',
                                  borderRadius: '20px',
                                  fontSize: '11px',
                                  fontWeight: 'bold',
                                  backgroundColor: badgeColor,
                                  color: badgeText
                                }}>
                                  {modLabel}
                                </span>
                              </td>
                              <td>{dateStr}</td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          );
        })()}

        {activeTab === 'mantenimiento' && (
          <div className="admin-tab-content animate-fadeIn">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px', margin: '20px 0' }}>
              
              {/* CARD 1: ACTUALIZAR NÓMINA */}
              <div style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '24px',
                boxShadow: 'var(--shadow-subtle)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                    <div style={{
                      backgroundColor: 'rgba(59, 130, 246, 0.15)',
                      color: '#3b82f6',
                      padding: '10px',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <UploadCloud size={24} />
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold' }}>Actualizar Nómina</h3>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Carga masiva de estudiantes</span>
                    </div>
                  </div>
                  
                  <p style={{ fontSize: '13.5px', lineHeight: '1.5', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                    Sube un archivo Excel (<code>.xlsx</code>) o CSV para actualizar los datos de la matrícula vigente. El sistema buscará coincidencias mediante el campo <strong>RUT</strong>.
                  </p>
                  
                  <ul style={{ fontSize: '12.5px', color: 'var(--text-secondary)', paddingLeft: '20px', lineHeight: '1.6', marginBottom: '24px' }}>
                    <li>Si el RUT existe, se actualizarán sus datos personales y correos de apoderados.</li>
                    <li>Si el RUT no existe, se creará un estudiante nuevo en la matrícula.</li>
                    <li>No se alterarán las elecciones de electivos ni las modalidades existentes.</li>
                  </ul>
                </div>
                
                <div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <label 
                      htmlFor="csv-upload-input" 
                      className="laap-btn-primary" 
                      style={{ 
                        margin: 0, 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        gap: '8px', 
                        cursor: isImporting ? 'not-allowed' : 'pointer',
                        opacity: isImporting ? 0.7 : 1
                      }}
                    >
                      {isImporting ? <RefreshCw className="animate-spin" size={16} /> : <Upload size={16} />}
                      <span>{isImporting ? 'Procesando nómina...' : 'Seleccionar Archivo (Excel/CSV)'}</span>
                    </label>
                    <input 
                      id="csv-upload-input"
                      type="file" 
                      accept=".xlsx, .xls, .csv" 
                      onChange={handleFileUpload} 
                      disabled={isImporting}
                      style={{ display: 'none' }}
                    />
                  </div>
                </div>
              </div>

              {/* CARD 2: REINICIAR AÑO ESCOLAR */}
              <div style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '24px',
                boxShadow: 'var(--shadow-subtle)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                    <div style={{
                      backgroundColor: 'rgba(239, 68, 68, 0.15)',
                      color: '#ef4444',
                      padding: '10px',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Trash2 size={24} />
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold' }}>Reiniciar Año Escolar</h3>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Operación altamente destructiva</span>
                    </div>
                  </div>
                  
                  <p style={{ fontSize: '13.5px', lineHeight: '1.5', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                    Limpia los registros de selección de electivos y vacantes para dar inicio a un nuevo año lectivo. 
                  </p>
                  
                  <div style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.08)',
                    border: '1px solid rgba(239, 68, 68, 0.2)',
                    borderRadius: '8px',
                    padding: '12px 14px',
                    marginBottom: '20px'
                  }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                      <AlertTriangle size={16} style={{ color: '#ef4444', flexShrink: 0, marginTop: '2px' }} />
                      <div style={{ fontSize: '12px', color: '#fca5a5', lineHeight: '1.4' }}>
                        Se eliminarán permanentemente todas las postulaciones, reservas temporales, listas de espera y modalidades técnico-profesionales de los alumnos. No se borrarán las cuentas de alumnos ni administradores.
                      </div>
                    </div>
                  </div>
                </div>
                
                <div>
                  <button 
                    onClick={() => {
                      setResetConfirmationText('');
                      setShowResetModal(true);
                    }}
                    className="laap-btn-danger" 
                    style={{ margin: 0, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                  >
                    <Trash2 size={16} />
                    <span>Iniciar Reinicio de Año Escolar</span>
                  </button>
                </div>
              </div>

              {/* CARD 3: CONTROL DE CORREOS A APODERADOS */}
              <div style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '24px',
                boxShadow: 'var(--shadow-subtle)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                    <div style={{
                      backgroundColor: guardianEmailsEnabled ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                      color: guardianEmailsEnabled ? '#10b981' : '#ef4444',
                      padding: '10px',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.3s ease'
                    }}>
                      {guardianEmailsEnabled ? <Mail size={24} /> : <MailX size={24} />}
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold' }}>Correos a Apoderados</h3>
                      <span style={{ 
                        fontSize: '12px', 
                        fontWeight: '600',
                        color: guardianEmailsEnabled ? '#10b981' : '#ef4444' 
                      }}>
                        Estado actual: {guardianEmailsEnabled ? 'HABILITADOS (Activo)' : 'DESHABILITADOS (Pruebas)'}
                      </span>
                    </div>
                  </div>
                  
                  <p style={{ fontSize: '13.5px', lineHeight: '1.5', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                    Permite habilitar o deshabilitar el envío automático de correos con acuses de recibo a los apoderados. El envío de comprobantes a los <strong>estudiantes permanecerá siempre activo</strong>.
                  </p>

                  <div style={{
                    backgroundColor: guardianEmailsEnabled ? 'rgba(16, 185, 129, 0.08)' : 'rgba(245, 158, 11, 0.08)',
                    border: guardianEmailsEnabled ? '1px solid rgba(16, 185, 129, 0.2)' : '1px solid rgba(245, 158, 11, 0.2)',
                    borderRadius: '8px',
                    padding: '12px 14px',
                    marginBottom: '20px'
                  }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                      <CheckCircle size={16} style={{ color: guardianEmailsEnabled ? '#10b981' : '#f59e0b', flexShrink: 0, marginTop: '2px' }} />
                      <div style={{ fontSize: '12px', color: guardianEmailsEnabled ? '#6ee7b7' : '#fcd34d', lineHeight: '1.4' }}>
                        {guardianEmailsEnabled ? (
                          <><strong>Envío en producción:</strong> Tanto el estudiante como sus apoderados recibirán los comprobantes al finalizar la postulación.</>
                        ) : (
                          <><strong>Modo Pruebas Activo:</strong> Se desactivó el envío a apoderados para realizar pruebas masivas sin enviarles correos. Los estudiantes seguirán recibiendo su comprobante.</>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                
                <div>
                  <button 
                    onClick={handleToggleGuardianEmails}
                    disabled={togglingGuardianEmails}
                    style={{
                      margin: 0,
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      padding: '11px 16px',
                      borderRadius: '8px',
                      fontWeight: 'bold',
                      fontSize: '14px',
                      cursor: togglingGuardianEmails ? 'wait' : 'pointer',
                      border: 'none',
                      transition: 'all 0.2s ease',
                      backgroundColor: guardianEmailsEnabled ? '#ef4444' : '#10b981',
                      color: '#ffffff',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}
                  >
                    {togglingGuardianEmails ? (
                      <RefreshCw className="animate-spin" size={16} />
                    ) : guardianEmailsEnabled ? (
                      <MailX size={16} />
                    ) : (
                      <Mail size={16} />
                    )}
                    <span>
                      {togglingGuardianEmails 
                        ? 'Guardando cambio...' 
                        : guardianEmailsEnabled 
                          ? 'Deshabilitar Correos a Apoderados' 
                          : 'Habilitar Correos a Apoderados'
                      }
                    </span>
                  </button>
                </div>
              </div>

              {/* CARD 4: RESTAURAR DESDE RESPALDO */}
              <div style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '24px',
                boxShadow: 'var(--shadow-subtle)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                    <div style={{
                      backgroundColor: 'rgba(59, 130, 246, 0.15)',
                      color: '#3b82f6',
                      padding: '10px',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Upload size={24} />
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold' }}>Restaurar Respaldo</h3>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Recuperar datos perdidos</span>
                    </div>
                  </div>
                  
                  <p style={{ fontSize: '13.5px', lineHeight: '1.5', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                    Sube un archivo Excel de "roster_electivos" descargado previamente para restaurar las postulaciones de los estudiantes si ocurrió un error.
                  </p>
                  
                </div>
                
                <div>
                  <input 
                    type="file" 
                    accept=".xlsx, .xls" 
                    ref={fileInputRef} 
                    style={{ display: 'none' }} 
                    onChange={handleRestoreFromExcel} 
                  />
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isResetting}
                    className="laap-btn-primary" 
                    style={{ margin: 0, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', opacity: isResetting ? 0.7 : 1 }}
                  >
                    <Upload size={16} />
                    <span>{isResetting ? "Restaurando..." : "Subir Archivo Excel"}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* IMPORT SUMMARY REPORT */}
            {importSummary && importSummary.show && (
              <div style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '24px',
                marginTop: '24px',
                boxShadow: 'var(--shadow-subtle)'
              }}>
                <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle size={18} style={{ color: '#10b981' }} />
                  Resumen de la Carga de Nómina
                </h3>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '20px' }}>
                  <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.02)', padding: '12px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', fontWeight: 'bold' }}>ALUMNOS NUEVOS</span>
                    <strong style={{ fontSize: '20px', color: '#10b981' }}>{importSummary.inserted}</strong>
                  </div>
                  <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.02)', padding: '12px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', fontWeight: 'bold' }}>ALUMNOS ACTUALIZADOS</span>
                    <strong style={{ fontSize: '20px', color: '#3b82f6' }}>{importSummary.updated}</strong>
                  </div>
                  <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.02)', padding: '12px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', fontWeight: 'bold' }}>ERRORES / SALTADOS</span>
                    <strong style={{ fontSize: '20px', color: importSummary.errors > 0 ? '#ef4444' : 'var(--text-secondary)' }}>{importSummary.errors}</strong>
                  </div>
                </div>

                {importSummary.errorsList && importSummary.errorsList.length > 0 && (
                  <div style={{ marginTop: '16px' }}>
                    <h4 style={{ margin: '0 0 8px 0', fontSize: '13px', color: '#ef4444', fontWeight: 'bold' }}>Detalle de Advertencias y Errores:</h4>
                    <div style={{
                      backgroundColor: 'rgba(239, 68, 68, 0.05)',
                      border: '1px solid rgba(239, 68, 68, 0.15)',
                      borderRadius: '8px',
                      padding: '12px',
                      maxHeight: '200px',
                      overflowY: 'auto',
                      fontFamily: 'monospace',
                      fontSize: '11.5px',
                      color: '#fca5a5'
                    }}>
                      {importSummary.errorsList.map((err, idx) => (
                        <div key={idx} style={{ marginBottom: '4px' }}>• {err}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* GESTION DIRECTA DE ALUMNOS */}
            <div className="admin-section-card" style={{ marginTop: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h2>Gestión Directa de Alumnos</h2>
                  <p style={{ margin: 0 }}>Listado completo de matrícula para mantenimiento manual (Eliminar alumnos retirados, corregir errores, etc).</p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  {mantenimientoSelectedStudents.length > 0 && (
                    <button 
                      className="laap-btn-danger" 
                      onClick={handleDeleteSelectedStudents}
                      style={{ padding: '0 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
                    >
                      <Trash2 size={16} />
                      Eliminar ({mantenimientoSelectedStudents.length})
                    </button>
                  )}
                  <button 
                    className="laap-btn-primary" 
                    onClick={() => setShowAddStudentModal(true)}
                    style={{ padding: '0 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Plus size={16} />
                    Añadir Estudiante
                  </button>
                </div>
              </div>

              <div style={{
                display: 'flex',
                gap: '16px',
                flexWrap: 'wrap',
                alignItems: 'center',
                backgroundColor: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '8px',
                padding: '12px 16px',
                marginBottom: '20px',
                marginTop: '16px'
              }}>
                <div className="search-box">
                  <Search size={16} />
                  <input
                    type="text"
                    placeholder="Buscar por nombre, RUT o correo..."
                    value={mantenimientoStudentSearch}
                    onChange={(e) => setMantenimientoStudentSearch(e.target.value)}
                    style={{ width: '250px' }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <label style={{ fontWeight: 'bold', fontSize: '13px', color: 'var(--text-secondary)' }}>Curso:</label>
                  <select
                    value={mantenimientoCursoFilter}
                    onChange={(e) => setMantenimientoCursoFilter(e.target.value)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      fontSize: '13px',
                      fontWeight: 'bold',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="all">Todos los cursos</option>
                    {Array.from(new Set(students.map(s => s.curso_actual).filter(Boolean))).sort().map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <label style={{ fontWeight: 'bold', fontSize: '13px', color: 'var(--text-secondary)' }}>Estado:</label>
                  <select
                    value={mantenimientoEstadoFilter}
                    onChange={(e) => setMantenimientoEstadoFilter(e.target.value)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      fontSize: '13px',
                      fontWeight: 'bold',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="all">Todos los estados</option>
                    <option value="Pendiente">Pendiente</option>
                    <option value="Eligiendo">Eligiendo (CH)</option>
                    <option value="Enviado (CH)">Enviado (CH)</option>
                    <option value="TP">TP (Gastronomía)</option>
                  </select>
                </div>
              </div>

              <div className="table-responsive">
                <table className="laap-admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }}>
                        <input 
                          type="checkbox" 
                          checked={mantenimientoSelectedStudents.length > 0 && students.length > 0 && mantenimientoSelectedStudents.length === students.filter(st => {
                            const query = mantenimientoStudentSearch.trim().toLowerCase();
                            const matchesSearch = !query || (st.nombre_completo || '').toLowerCase().includes(query) || (st.rut || '').toLowerCase().includes(query) || (st.correo || '').toLowerCase().includes(query);
                            const matchesCurso = mantenimientoCursoFilter === 'all' || st.curso_actual === mantenimientoCursoFilter;
                            const matchesEstado = mantenimientoEstadoFilter === 'all' || getStudentStatusString(st) === mantenimientoEstadoFilter;
                            return matchesSearch && matchesCurso && matchesEstado;
                          }).length}
                          onChange={(e) => {
                            if (e.target.checked) {
                              const filtered = students.filter(st => {
                                const query = mantenimientoStudentSearch.trim().toLowerCase();
                                const matchesSearch = !query || (st.nombre_completo || '').toLowerCase().includes(query) || (st.rut || '').toLowerCase().includes(query) || (st.correo || '').toLowerCase().includes(query);
                                const matchesCurso = mantenimientoCursoFilter === 'all' || st.curso_actual === mantenimientoCursoFilter;
                                const matchesEstado = mantenimientoEstadoFilter === 'all' || getStudentStatusString(st) === mantenimientoEstadoFilter;
                                return matchesSearch && matchesCurso && matchesEstado;
                              });
                              setMantenimientoSelectedStudents(filtered.map(st => st.id));
                            } else {
                              setMantenimientoSelectedStudents([]);
                            }
                          }}
                        />
                      </th>
                      <th>RUT</th>
                      <th>Nombre</th>
                      <th>Correo Institucional</th>
                      <th>Curso</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const filteredStudentsMantenimiento = students.filter(st => {
                        const query = mantenimientoStudentSearch.trim().toLowerCase();
                        const matchesSearch = !query || 
                          (st.nombre_completo || '').toLowerCase().includes(query) || 
                          (st.rut || '').toLowerCase().includes(query) || 
                          (st.correo || '').toLowerCase().includes(query);
                        const matchesCurso = mantenimientoCursoFilter === 'all' || st.curso_actual === mantenimientoCursoFilter;
                        const matchesEstado = mantenimientoEstadoFilter === 'all' || getStudentStatusString(st) === mantenimientoEstadoFilter;
                        return matchesSearch && matchesCurso && matchesEstado;
                      });

                      if (filteredStudentsMantenimiento.length === 0) {
                        return (
                          <tr>
                            <td colSpan="7" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>
                              No se encontraron alumnos con los filtros actuales.
                            </td>
                          </tr>
                        );
                      }

                      return filteredStudentsMantenimiento.map(st => (
                        <tr key={st.id} className={mantenimientoSelectedStudents.includes(st.id) ? 'selected-row' : ''} style={{ backgroundColor: mantenimientoSelectedStudents.includes(st.id) ? 'rgba(59, 130, 246, 0.05)' : '' }}>
                          <td>
                            <input 
                              type="checkbox" 
                              checked={mantenimientoSelectedStudents.includes(st.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setMantenimientoSelectedStudents(prev => [...prev, st.id]);
                                } else {
                                  setMantenimientoSelectedStudents(prev => prev.filter(id => id !== st.id));
                                }
                              }}
                            />
                          </td>
                          <td style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>{st.rut}</td>
                          <td><strong>{st.nombre_completo}</strong></td>
                          <td>{st.correo}</td>
                          <td>{st.curso_actual}</td>
                          <td>
                            {(() => {
                              const isTP = getStudentStatusString(st) === 'TP';
                              const hasSubmitted = getStudentStatusString(st) === 'Enviado (CH)';
                              const isEligiendo = getStudentStatusString(st) === 'Eligiendo';
                              
                              if (isTP) {
                                return <span className="status-pill available" style={{ fontSize: '10px', padding: '2px 6px', backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#34d399' }}>TP</span>;
                              } else if (hasSubmitted) {
                                return <span className="status-pill available" style={{ fontSize: '10px', padding: '2px 6px' }}>Enviado (CH)</span>;
                              } else if (isEligiendo) {
                                return <span className="status-pill full" style={{ fontSize: '10px', padding: '2px 6px', backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24' }}>Eligiendo</span>;
                              } else {
                                return <span className="status-pill full" style={{ fontSize: '10px', padding: '2px 6px' }}>Pendiente</span>;
                              }
                            })()}
                          </td>
                          <td>
                            <button 
                              className="btn-table-danger" 
                              onClick={() => handleDeleteStudent(st.id, st.nombre_completo)}
                              title="Eliminar alumno permanentemente"
                              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                            >
                              <Trash2 size={16} /> Eliminar
                            </button>
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'acuses' && (
          <div className="admin-tab-content animate-fadeIn">
            {/* Header / Info block */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldCheck size={24} style={{ color: '#60a5fa' }} />
                  Control de Acuses de Recibo de Apoderados
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px', marginTop: '4px' }}>
                  Monitoree el consentimiento y firma digital simple de los apoderados sobre la selección académica de los estudiantes.
                </p>
              </div>

              <button 
                onClick={handleExportAcusesExcel}
                className="laap-btn-success"
                style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}
                disabled={acuseRecibos.length === 0}
              >
                <FileSpreadsheet size={16} />
                <span>Exportar Reporte a Excel</span>
              </button>
            </div>

            {/* Stats Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
              <div style={{ backgroundColor: 'var(--bg-card)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-subtle)' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', fontWeight: 'bold', textTransform: 'uppercase' }}>Total Solicitados</span>
                <strong style={{ fontSize: '24px', color: '#60a5fa' }}>{acuseRecibos.length}</strong>
              </div>
              <div style={{ backgroundColor: 'var(--bg-card)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-subtle)' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', fontWeight: 'bold', textTransform: 'uppercase' }}>Confirmados / Firmados</span>
                <strong style={{ fontSize: '24px', color: '#10b981' }}>{acuseRecibos.filter(a => a.confirmado).length}</strong>
              </div>
              <div style={{ backgroundColor: 'var(--bg-card)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-subtle)' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', fontWeight: 'bold', textTransform: 'uppercase' }}>Pendientes</span>
                <strong style={{ fontSize: '24px', color: '#d97706' }}>{acuseRecibos.filter(a => !a.confirmado).length}</strong>
              </div>
              <div style={{ backgroundColor: 'var(--bg-card)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-subtle)' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', fontWeight: 'bold', textTransform: 'uppercase' }}>Tasa de Respuesta</span>
                <strong style={{ fontSize: '24px', color: '#a78bfa' }}>
                  {acuseRecibos.length > 0 ? Math.round((acuseRecibos.filter(a => a.confirmado).length / acuseRecibos.length) * 100) : 0}%
                </strong>
              </div>
            </div>

            {/* Filter controls */}
            <div style={{ 
              display: 'flex', 
              flexWrap: 'wrap', 
              gap: '16px', 
              marginBottom: '20px', 
              padding: '16px', 
              backgroundColor: 'rgba(255,255,255,0.02)', 
              borderRadius: '8px', 
              border: '1px solid var(--border-color)',
              alignItems: 'center'
            }}>
              {/* Search Bar */}
              <div style={{ flex: '1 1 300px', position: 'relative' }}>
                <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                <input
                  type="text"
                  placeholder="Buscar por estudiante, RUT o correo de apoderado..."
                  style={{
                    width: '100%',
                    padding: '8px 12px 8px 36px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'rgba(0,0,0,0.2)',
                    color: 'white',
                    fontSize: '13.5px'
                  }}
                  value={acuseSearchQuery}
                  onChange={(e) => setAcuseSearchQuery(e.target.value)}
                />
              </div>

              {/* Status Select */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '500' }}>Estado:</span>
                <select
                  style={{
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'rgba(0,0,0,0.2)',
                    color: 'white',
                    fontSize: '13.5px',
                    cursor: 'pointer'
                  }}
                  value={acuseFilter}
                  onChange={(e) => setAcuseFilter(e.target.value)}
                >
                  <option value="all">Todos los acuses</option>
                  <option value="pending">Solo Pendientes</option>
                  <option value="confirmed">Solo Confirmados</option>
                </select>
              </div>
            </div>

            {/* Data Table */}
            <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '12px', overflow: 'hidden', boxShadow: 'var(--shadow-subtle)' }}>
              <div className="table-responsive" style={{ overflowX: 'auto' }}>
                <table className="laap-admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th>Estudiante / RUT</th>
                      <th>Curso</th>
                      <th>Correo Apoderado</th>
                      <th>Tipo</th>
                      <th>Estado</th>
                      <th>Fecha Firma</th>
                      <th>Info Red</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAcuseRecibos.length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                          No se encontraron registros de acuse de recibo que coincidan con los filtros.
                        </td>
                      </tr>
                    ) : (
                      filteredAcuseRecibos.map((row) => {
                        const student = students.find(s => s.id === row.alumno_id) || {};
                        const dateStr = formatChileanTime(row.confirmado_at);
                        const createdStr = row.created_at ? new Date(row.created_at).toLocaleDateString('es-CL') : '—';

                        return (
                          <tr key={row.id}>
                            <td>
                              <strong>{student.nombre_completo || 'Desconocido'}</strong>
                              <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontFamily: 'monospace', display: 'block', marginTop: '2px' }}>
                                RUT: {student.rut || '—'}
                              </span>
                            </td>
                            <td>{student.curso_actual || '—'}</td>
                            <td>
                              <span style={{ fontSize: '13px', fontFamily: 'monospace' }}>{row.correo_destinatario}</span>
                            </td>
                            <td>
                              <span style={{ fontSize: '12px', fontWeight: '500', color: row.tipo_confirmacion === 'apoderado_1' ? '#3b82f6' : '#a78bfa' }}>
                                {row.tipo_confirmacion === 'apoderado_1' ? 'Principal (1)' : 'Secundario (2)'}
                              </span>
                            </td>
                            <td>
                              <span style={{
                                display: 'inline-flex',
                                padding: '4px 8px',
                                borderRadius: '20px',
                                fontSize: '11px',
                                fontWeight: 'bold',
                                backgroundColor: row.confirmado ? 'rgba(16, 185, 129, 0.15)' : 'rgba(217, 119, 6, 0.15)',
                                color: row.confirmado ? '#10b981' : '#d97706'
                              }}>
                                {row.confirmado ? 'Confirmado' : 'Pendiente'}
                              </span>
                            </td>
                            <td>
                              <div>{dateStr}</div>
                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>Enviado: {createdStr}</span>
                            </td>
                            <td>
                              <div style={{ fontSize: '11px', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={row.user_agent}>
                                <strong>IP:</strong> {row.ip_address || '—'}
                              </div>
                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>UA: {row.user_agent || '—'}</span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* MODAL CREAR / EDITAR ELECTIVO */}
        {showModal && (
          <div className="laap-modal-backdrop">
            <div className="laap-modal-card animate-scaleIn">
              <div className="modal-header">
                <h2>{modalType === 'create' ? 'Crear Nuevo Electivo' : 'Editar Asignatura'}</h2>
                <button className="btn-modal-close" onClick={() => setShowModal(false)}>×</button>
              </div>

              <form onSubmit={handleSaveElective} className="modal-form">
                <div className="form-group">
                  <label>Nombre de la Asignatura</label>
                  <input
                    type="text"
                    required
                    value={currentElective.nombre ?? ""}
                    onChange={(e) => setCurrentElective({ ...currentElective, nombre: e.target.value })}
                    placeholder="Ej. Robótica Avanzada"
                  />
                </div>

                <div className="form-group">
                  <label>Descripción Académica</label>
                  <textarea
                    rows="3"
                    required
                    value={currentElective.descripcion ?? ""}
                    onChange={(e) => setCurrentElective({ ...currentElective, descripcion: e.target.value })}
                    placeholder="Detalles sobre el contenido del curso..."
                  />
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label>Docente / Profesor</label>
                    <input
                      type="text"
                      required
                      value={currentElective.docente ?? ""}
                      onChange={(e) => setCurrentElective({ ...currentElective, docente: e.target.value })}
                      placeholder="Ej. Ing. Alan Turing"
                    />
                  </div>
                  <div className="form-group">
                    <label>Cupos Totales (Capacidad)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={currentElective.cupos_maximos ?? 35}
                      onChange={(e) => setCurrentElective({ ...currentElective, cupos_maximos: e.target.value })}
                      placeholder="15"
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label>Horario Asignado</label>
                    <select
                      value={currentElective.horario_id ?? ""}
                      onChange={(e) => setCurrentElective({ ...currentElective, horario_id: e.target.value })}
                    >
                      {horarios.map(h => (
                        <option key={h.id} value={h.id}>{h.nombre}</option>
                      ))}
                      {horarios.length === 0 && (
                        <>
                          <option value="1">Horario 1</option>
                          <option value="2">Horario 2</option>
                          <option value="3">Horario 3</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Área Temática</label>
                    <select
                      value={currentElective.area_id ?? ""}
                      onChange={(e) => setCurrentElective({ ...currentElective, area_id: e.target.value })}
                    >
                      {areas.map(a => (
                        <option key={a.id} value={a.id}>Área {a.codigo || a.nombre}</option>
                      ))}
                      {areas.length === 0 && (
                        <>
                          <option value="A">Área A</option>
                          <option value="B">Área B</option>
                          <option value="C">Área C</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>

                <div className="form-row-2" style={{ marginTop: '12px' }}>
                  <div className="form-group">
                    <label>Nivel de Destino (Proceso)</label>
                    <select
                      value={currentElective.nivel_destino ?? "3M"}
                      onChange={(e) => setCurrentElective({ ...currentElective, nivel_destino: e.target.value })}
                    >
                      <option value="3M">3° Medio (Actuales 2° Medio)</option>
                      <option value="4M">4° Medio (Actuales 3° Medio)</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '24px' }}>
                    <input
                      type="checkbox"
                      id="elActivo"
                      checked={currentElective.activo ?? true}
                      onChange={(e) => setCurrentElective({ ...currentElective, activo: e.target.checked })}
                    />
                    <label htmlFor="elActivo" style={{ cursor: 'pointer', fontWeight: 'bold' }}>Electivo Activo y Habilitado</label>
                  </div>
                </div>

                <div className="modal-actions">
                  <button type="button" className="laap-btn-text" onClick={() => setShowModal(false)}>
                    Cancelar
                  </button>
                  <button type="submit" className="laap-btn-primary">
                    Guardar Cambios
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL EDITAR POSTULACIÓN DEL ALUMNO */}
        {editingPostulacion && (() => {
          const student = students.find(s => s.id === editingPostulacion.alumno_id) || {};
          const nivelDestino = getStudentNivelDestino(student.curso_actual) || '3M';
          const availableElectives = electives.filter(e =>
            e.activo &&
            String(e.horario_id) === String(editingPostulacion.horario_id) &&
            e.nivel_destino === nivelDestino
          );

          return (
            <div className="laap-modal-backdrop">
              <div className="laap-modal-card animate-scaleIn">
                <div className="modal-header">
                  <h2>Modificar Electivo Asignado</h2>
                  <button className="btn-modal-close" onClick={() => setEditingPostulacion(null)}>×</button>
                </div>

                <form onSubmit={handleSavePostulacionEdit} className="modal-form">
                  <div style={{
                    padding: '12px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    marginBottom: '16px',
                    fontSize: '13px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}>
                    <div><strong>Estudiante:</strong> {student.nombre_completo}</div>
                    <div><strong>RUT:</strong> {student.rut || 'No registrado'}</div>
                    <div><strong>Curso Actual:</strong> {student.curso_actual || '3° Medio'}</div>
                    <div><strong>Bloque Horario:</strong> {getScheduleName(editingPostulacion.horario_id)}</div>
                  </div>

                  <div className="form-group">
                    <label>Seleccionar Nueva Asignatura para este Horario</label>
                    <select
                      value={newElectiveId}
                      onChange={(e) => setNewElectiveId(e.target.value)}
                      required
                      style={{
                        width: '100%',
                        padding: '10px',
                        borderRadius: '6px',
                        border: '1px solid rgba(255,255,255,0.1)',
                        backgroundColor: 'rgba(0,0,0,0.2)',
                        color: 'white',
                        fontSize: '14px'
                      }}
                    >
                      <option value="" disabled>Seleccione una opción...</option>
                      {availableElectives.map(el => {
                        const cupoDetail = cupos.find(c => c.electivo_id === el.id || c.id === el.id) || {};
                        const vacantes = (el.cupos_maximos - (cupoDetail.cupos_ocupados || 0));
                        return (
                          <option key={el.id} value={el.id} style={{ backgroundColor: '#1f2937' }}>
                            {el.nombre} (Vacantes: {vacantes > 0 ? vacantes : 'Sin cupo'})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="modal-actions" style={{ marginTop: '20px' }}>
                    <button
                      type="button"
                      className="laap-btn-text"
                      onClick={() => setEditingPostulacion(null)}
                      disabled={savingPostulacion}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="laap-btn-primary"
                      disabled={savingPostulacion || !newElectiveId}
                    >
                      {savingPostulacion ? 'Guardando...' : 'Confirmar Cambio'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          );
        })()}

        {/* MODAL EDITAR ESTUDIANTE / APODERADOS */}
        {showStudentModal && editingStudent && (
          <div className="laap-modal-backdrop">
            <div className="laap-modal-card animate-scaleIn" style={{ maxWidth: '500px' }}>
              <div className="modal-header">
                <h2>Editar Ficha del Estudiante</h2>
                <button className="btn-modal-close" onClick={() => setShowStudentModal(false)}>×</button>
              </div>

              <form onSubmit={handleSaveStudentDetails} className="modal-form">
                <div className="form-group">
                  <label>Nombre Completo</label>
                  <input
                    type="text"
                    required
                    style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(0,0,0,0.2)', color: 'white' }}
                    value={editingStudent.nombre_completo ?? ""}
                    onChange={(e) => setEditingStudent({ ...editingStudent, nombre_completo: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>RUT</label>
                    <input
                      type="text"
                      style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(0,0,0,0.2)', color: 'white' }}
                      value={editingStudent.rut ?? ""}
                      onChange={(e) => setEditingStudent({ ...editingStudent, rut: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Curso Actual</label>
                    <input
                      type="text"
                      style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(0,0,0,0.2)', color: 'white' }}
                      value={editingStudent.curso_actual ?? ""}
                      onChange={(e) => setEditingStudent({ ...editingStudent, curso_actual: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Correo Electrónico Alumno</label>
                  <input
                    type="email"
                    required
                    style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(0,0,0,0.2)', color: 'white' }}
                    value={editingStudent.correo ?? ""}
                    onChange={(e) => setEditingStudent({ ...editingStudent, correo: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px', marginTop: '16px' }}>
                  <label style={{ color: '#60a5fa', fontWeight: 'bold', fontSize: '13px' }}>📧 Contactos de Apoderados (Para comprobante)</label>
                </div>

                <div className="form-group">
                  <label>Correo Apoderado Principal</label>
                  <input
                    type="email"
                    placeholder="ejemplo@correo.com"
                    style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(0,0,0,0.2)', color: 'white' }}
                    value={editingStudent.correo_apoderado_1 ?? ""}
                    onChange={(e) => setEditingStudent({ ...editingStudent, correo_apoderado_1: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Correo Apoderado Secundario (Opcional)</label>
                  <input
                    type="email"
                    placeholder="ejemplo2@correo.com"
                    style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(0,0,0,0.2)', color: 'white' }}
                    value={editingStudent.correo_apoderado_2 ?? ""}
                    onChange={(e) => setEditingStudent({ ...editingStudent, correo_apoderado_2: e.target.value })}
                  />
                </div>

                <div className="modal-actions" style={{ marginTop: '24px' }}>
                  <button type="button" className="laap-btn-text" onClick={() => setShowStudentModal(false)}>
                    Cancelar
                  </button>
                  <button type="submit" className="laap-btn-primary">
                    Guardar Cambios
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL REINICIAR AÑO ESCOLAR */}
        {showResetModal && (
          <div className="laap-modal-backdrop">
            <div className="laap-modal-card animate-scaleIn" style={{ maxWidth: '480px', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
              <div className="modal-header" style={{ borderBottom: '1px solid rgba(239, 68, 68, 0.15)' }}>
                <h2 style={{ color: '#ef4444', display: 'flex', alignItems: 'center', gap: '8px', margin: 0, fontSize: '20px' }}>
                  <AlertTriangle size={20} />
                  ¿Reiniciar Año Escolar?
                </h2>
                <button className="btn-modal-close" onClick={() => setShowResetModal(false)}>×</button>
              </div>

              <form onSubmit={handleSchoolYearReset} className="modal-form" style={{ marginTop: '16px' }}>
                <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: '1.5', margin: '0 0 16px 0' }}>
                  Estás a punto de borrar todos los datos transaccionales del proceso actual para iniciar un nuevo periodo lectivo. Esta acción <strong>no se puede deshacer</strong>.
                </p>

                <div style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.05)',
                  border: '1px solid rgba(239, 68, 68, 0.15)',
                  borderRadius: '8px',
                  padding: '12px 14px',
                  marginBottom: '20px',
                  fontSize: '12px',
                  color: '#fca5a5',
                  lineHeight: '1.5'
                }}>
                  <strong>Se realizarán las siguientes acciones:</strong>
                  <ul style={{ margin: '6px 0 0 16px', padding: 0 }}>
                    <li>Eliminar permanentemente todas las postulaciones confirmadas {resetTargetLevel !== 'ALL' ? `(solo ${resetTargetLevel === '2M' ? '2dos' : '3ros'} medios)` : ''}.</li>
                    <li>Eliminar todas las reservas de cupos temporales {resetTargetLevel !== 'ALL' ? `(solo ${resetTargetLevel === '2M' ? '2dos' : '3ros'} medios)` : ''}.</li>
                    <li>Vaciar todas las listas de espera {resetTargetLevel !== 'ALL' ? `(solo ${resetTargetLevel === '2M' ? '2dos' : '3ros'} medios)` : ''}.</li>
                    <li>Eliminar elecciones de modalidad Técnico-Profesional {resetTargetLevel !== 'ALL' ? `(solo ${resetTargetLevel === '2M' ? '2dos' : '3ros'} medios)` : ''}.</li>
                    <li>Restablecer el estado a "no postulado" a los estudiantes afectados.</li>
                    {resetTargetLevel === 'ALL' && <li>Cerrar todos los procesos activos de postulación.</li>}
                  </ul>
                </div>

                {/* OPCIÓN ADICIONAL: SELECCIONAR NIVEL */}
                <div className="form-group" style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '8px', 
                  padding: '12px',
                  borderRadius: '6px',
                  backgroundColor: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid var(--border-color)',
                  marginBottom: '20px'
                }}>
                  <span style={{ fontSize: '12.5px', fontWeight: 'bold', color: 'var(--text-primary)' }}>¿Qué nivel deseas reiniciar?</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                    <input
                      type="radio"
                      id="targetLevelAll"
                      name="targetLevel"
                      checked={resetTargetLevel === 'ALL'}
                      onChange={() => setResetTargetLevel('ALL')}
                      style={{ cursor: 'pointer' }}
                    />
                    <label htmlFor="targetLevelAll" style={{ cursor: 'pointer', fontSize: '13px', fontWeight: '500', color: resetTargetLevel === 'ALL' ? '#fca5a5' : 'var(--text-primary)' }}>
                      Reinicio Completo (Todos los niveles)
                    </label>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="radio"
                      id="targetLevel2M"
                      name="targetLevel"
                      checked={resetTargetLevel === '2M'}
                      onChange={() => setResetTargetLevel('2M')}
                      style={{ cursor: 'pointer' }}
                    />
                    <label htmlFor="targetLevel2M" style={{ cursor: 'pointer', fontSize: '13px', fontWeight: '500' }}>
                      Solo 2° Medios (Alumnos que pasan a 3° Medio)
                    </label>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="radio"
                      id="targetLevel3M"
                      name="targetLevel"
                      checked={resetTargetLevel === '3M'}
                      onChange={() => setResetTargetLevel('3M')}
                      style={{ cursor: 'pointer' }}
                    />
                    <label htmlFor="targetLevel3M" style={{ cursor: 'pointer', fontSize: '13px', fontWeight: '500' }}>
                      Solo 3° Medios (Alumnos que pasan a 4° Medio)
                    </label>
                  </div>
                </div>

                {/* OPCIÓN ADICIONAL: LIMPIAR ELECTIVOS (Solo visible en reinicio completo) */}
                {resetTargetLevel === 'ALL' && (
                  <div className="form-group" style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    gap: '8px', 
                    padding: '12px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid var(--border-color)',
                    marginBottom: '20px'
                  }}>
                    <span style={{ fontSize: '12.5px', fontWeight: 'bold', color: 'var(--text-primary)' }}>¿Qué hacer con las asignaturas electivas creadas?</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                      <input
                        type="radio"
                        id="preserveElectivosTrue"
                        name="preserveElectivos"
                        checked={resetPreserveElectivos === true}
                        onChange={() => setResetPreserveElectivos(true)}
                        style={{ cursor: 'pointer' }}
                      />
                      <label htmlFor="preserveElectivosTrue" style={{ cursor: 'pointer', fontSize: '13px', fontWeight: '500' }}>
                        Mantener las asignaturas electivas vigentes
                      </label>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="radio"
                        id="preserveElectivosFalse"
                        name="preserveElectivos"
                        checked={resetPreserveElectivos === false}
                        onChange={() => setResetPreserveElectivos(false)}
                        style={{ cursor: 'pointer' }}
                      />
                      <label htmlFor="preserveElectivosFalse" style={{ cursor: 'pointer', fontSize: '13px', fontWeight: '500', color: '#fca5a5' }}>
                        Borrar también todas las asignaturas electivas
                      </label>
                    </div>
                  </div>
                )}

                <div className="form-group">
                  <label style={{ fontWeight: 'bold', fontSize: '12.5px', color: 'var(--text-primary)' }}>
                    Para confirmar, escribe la palabra <strong style={{ color: '#ef4444' }}>REINICIAR</strong>:
                  </label>
                  <input
                    type="text"
                    required
                    style={{ 
                      width: '100%', 
                      padding: '10px', 
                      borderRadius: '6px', 
                      border: '1px solid rgba(239, 68, 68, 0.3)', 
                      backgroundColor: 'rgba(0,0,0,0.2)', 
                      color: 'white',
                      fontFamily: 'monospace',
                      fontWeight: 'bold',
                      letterSpacing: '1px',
                      textAlign: 'center',
                      marginTop: '6px'
                    }}
                    placeholder="REINICIAR"
                    value={resetConfirmationText}
                    onChange={(e) => setResetConfirmationText(e.target.value)}
                  />
                </div>

                <div className="modal-actions" style={{ marginTop: '24px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
                  <button 
                    type="button" 
                    className="laap-btn-text" 
                    onClick={() => setShowResetModal(false)}
                    disabled={isResetting}
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit" 
                    className="laap-btn-danger"
                    disabled={isResetting || resetConfirmationText !== 'REINICIAR'}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    {isResetting ? <RefreshCw className="animate-spin" size={14} /> : null}
                    <span>{isResetting ? 'Reiniciando...' : 'Sí, Reiniciar Todo'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL ASIGNACIÓN LISTA ESPERA */}
        {showWaitlistModal && waitlistAssignData && (
          <div className="laap-modal-backdrop animate-fadeIn">
            <div className="laap-modal-card" style={{ maxWidth: '500px' }}>
              <div className="modal-header">
                <h2 style={{ margin: 0, fontSize: '18px' }}>Confirmar Asignación de Sobrecupo</h2>
                <button className="btn-modal-close" onClick={() => setShowWaitlistModal(false)}>×</button>
              </div>
              
              <div className="modal-form" style={{ padding: '20px 0' }}>
                <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <p style={{ margin: '0 0 10px 0' }}>Estás a punto de reasignar oficialmente a:</p>
                <h3 style={{ margin: '0 0 15px 0', color: '#1e293b' }}>{waitlistAssignData.alumno_nombre}</h3>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '15px' }}>
                  <div style={{ backgroundColor: '#fee2e2', padding: '12px', borderRadius: '6px', border: '1px solid #fca5a5' }}>
                    <p style={{ margin: '0 0 5px 0', fontSize: '0.85rem', color: '#991b1b', fontWeight: 'bold' }}>Electivo Actual (Se liberará cupo)</p>
                    <p style={{ margin: 0, color: '#7f1d1d' }}>
                      {waitlistAssignData.electivo_actual_nombre}
                      {waitlistAssignData.electivo_actual_area && <span style={{ fontSize: '12px', fontStyle: 'italic', marginLeft: '6px', opacity: 0.8 }}>(Área {waitlistAssignData.electivo_actual_area})</span>}
                    </p>
                  </div>
                  <div style={{ backgroundColor: '#dcfce7', padding: '12px', borderRadius: '6px', border: '1px solid #86efac' }}>
                    <p style={{ margin: '0 0 5px 0', fontSize: '0.85rem', color: '#166534', fontWeight: 'bold' }}>Nuevo Electivo (Lista Espera)</p>
                    {(() => {
                      // El electivo original de la lista de espera para extraer el nivel
                      // Nota: waitlistAssignData contiene el ID original asignado inicialmente
                      const originalEl = electives.find(e => e.id === waitlistAssignData.nuevo_electivo_id) || electives.find(e => e.nombre === waitlistAssignData.nuevo_electivo_nombre);
                      const currentNivel = originalEl ? originalEl.nivel_destino : '3M';

                      const alternativeElectives = electives.filter(e => 
                        String(e.horario_id) === String(waitlistAssignData.horario_id) &&
                        e.nivel_destino === currentNivel &&
                        e.activo === true
                      );

                      return (
                        <select
                          className="laap-input"
                          value={waitlistAssignData.nuevo_electivo_id}
                          onChange={(e) => {
                            const newElId = e.target.value;
                            const newEl = electives.find(el => String(el.id) === String(newElId));
                            if (newEl) {
                              setWaitlistAssignData(prev => ({
                                ...prev,
                                nuevo_electivo_id: newEl.id,
                                nuevo_electivo_nombre: newEl.nombre,
                                nuevo_electivo_area: getAreaCode(newEl.area_id)
                              }));
                            }
                          }}
                          style={{ 
                            width: '100%', 
                            fontSize: '13px', 
                            padding: '6px', 
                            border: '1px solid #86efac', 
                            borderRadius: '4px', 
                            backgroundColor: '#f0fdf4', 
                            color: '#14532d',
                            outline: 'none',
                            cursor: 'pointer'
                          }}
                        >
                          {alternativeElectives.map(e => {
                            const areaCode = getAreaCode(e.area_id);
                            return (
                              <option key={e.id} value={e.id}>
                                {e.nombre} (Área {areaCode})
                              </option>
                            );
                          })}
                        </select>
                      );
                    })()}
                  </div>
                </div>
                
                <p style={{ margin: '15px 0 0 0', fontSize: '0.9rem', color: '#64748b' }}>
                  <strong>Bloque:</strong> {waitlistAssignData.horario_nombre}
                </p>
              </div>

              {/* Otras Asignaturas del Estudiante */}
              <div style={{ marginTop: '16px', padding: '12px', backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
                <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', color: 'var(--text-primary)' }}>Asignaturas inscritas actualmente:</h4>
                {(() => {
                  const studentPostulaciones = postulaciones.filter(p => p.alumno_id === waitlistAssignData.alumno_id);
                  if (studentPostulaciones.length === 0) {
                    return <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>El estudiante no tiene asignaturas inscritas.</p>;
                  }
                  // Ordenar por horario
                  const sorted = [...studentPostulaciones].sort((a, b) => {
                    const ha = horarios.find(h => String(h.id) === String(a.horario_id))?.orden || 0;
                    const hb = horarios.find(h => String(h.id) === String(b.horario_id))?.orden || 0;
                    return ha - hb;
                  });
                  
                  return (
                    <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                      {sorted.map(p => {
                        const el = electives.find(e => e.id === p.electivo_id);
                        const hor = horarios.find(h => String(h.id) === String(p.horario_id));
                        const area = el ? areas.find(a => a.id === el.area_id) : null;
                        const areaName = area ? `Área ${area.codigo}` : '';
                        const isTheOneChanging = String(p.horario_id) === String(waitlistAssignData.horario_id);
                        
                        return (
                          <li key={p.id} style={{ marginBottom: '4px', color: isTheOneChanging ? '#ef4444' : 'inherit', textDecoration: isTheOneChanging ? 'line-through' : 'none' }}>
                            <strong>{hor ? hor.nombre : `Bloque ${p.horario_id}`}:</strong> {el ? el.nombre : 'Desconocido'} 
                            {areaName && <span style={{ fontSize: '11px', color: isTheOneChanging ? '#ef4444' : '#64748b', fontStyle: 'italic', marginLeft: '6px' }}>({areaName})</span>}
                            {isTheOneChanging && <span style={{ marginLeft: '8px', fontSize: '11px', backgroundColor: '#fee2e2', color: '#991b1b', padding: '2px 6px', borderRadius: '4px', textDecoration: 'none', display: 'inline-block' }}>Se liberará</span>}
                          </li>
                        );
                      })}
                    </ul>
                  );
                })()}
              </div>
              
              </div>
              <p style={{ color: '#b45309', backgroundColor: '#fef3c7', padding: '10px', borderRadius: '4px', fontSize: '0.9rem' }}>
                ⚠️ Si confirmas, el alumno será inscrito como <strong>SOBRECUPO</strong> si el electivo destino ya estaba lleno. Se le quitará de la lista de espera de forma permanente.
              </p>
              
              <div className="modal-actions" style={{ marginTop: '24px' }}>
                <button type="button" className="laap-btn-text" onClick={() => setShowWaitlistModal(false)} disabled={isAssigningWaitlist}>
                  Cancelar
                </button>
                <button type="button" className="laap-btn-primary" onClick={handleAssignWaitlist} disabled={isAssigningWaitlist}>
                  {isAssigningWaitlist ? 'Procesando...' : 'Confirmar Asignación'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL AÑADIR A LISTA DE ESPERA MANUAL */}
        {showManualWaitlistModal && (
          <div className="laap-modal-backdrop animate-fadeIn">
            <div className="laap-modal-card" style={{ maxWidth: '550px' }}>
              <div className="modal-header">
                <h2 style={{ margin: 0, fontSize: '18px' }}>Añadir a Lista de Espera</h2>
                <button className="btn-modal-close" onClick={() => {
                  setShowManualWaitlistModal(false);
                  setManualWaitlistStudent(null);
                  setManualWaitlistElectivo('');
                }}>×</button>
              </div>
              
              <form onSubmit={handleAddManualWaitlist} className="modal-form" style={{ padding: '20px 0' }}>
                {!manualWaitlistStudent ? (
                  <div className="form-group">
                    <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Buscar Estudiante</label>
                    <div style={{ position: 'relative', marginBottom: '10px' }}>
                      <Search size={16} style={{ position: 'absolute', left: '10px', top: '10px', color: '#9ca3af' }} />
                      <input
                        type="text"
                        placeholder="Buscar por nombre, RUT o correo..."
                        value={waitlistSearchQuery}
                        onChange={(e) => setWaitlistSearchQuery(e.target.value)}
                        autoFocus
                        style={{
                          width: '100%',
                          padding: '8px 10px 8px 34px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-color)',
                          backgroundColor: 'var(--bg-input)',
                          color: 'var(--text-primary)',
                          fontSize: '13px'
                        }}
                      />
                    </div>
                    <div style={{ maxHeight: '250px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: '6px', backgroundColor: 'rgba(0,0,0,0.1)' }}>
                      {students.filter(st => {
                        const q = waitlistSearchQuery.toLowerCase();
                        if (!q) return false;
                        return (st.nombre_completo?.toLowerCase().includes(q) || 
                                st.rut?.toLowerCase().includes(q) || 
                                st.correo?.toLowerCase().includes(q));
                      }).slice(0, 10).map(st => (
                        <div
                          key={st.id}
                          onClick={() => setManualWaitlistStudent(st)}
                          style={{
                            padding: '12px',
                            borderBottom: '1px solid var(--border-color)',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '4px',
                            backgroundColor: 'var(--bg-card)'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-card)'}
                        >
                          <strong style={{ fontSize: '12.5px' }}>{formatNombre(st.nombre_completo)}</strong>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{st.rut || 'Sin RUT'} | Curso: {st.curso_actual || '3° Medio'}</span>
                        </div>
                      ))}
                      {waitlistSearchQuery && students.filter(st => {
                        const q = waitlistSearchQuery.toLowerCase();
                        return (st.nombre_completo?.toLowerCase().includes(q) || 
                                st.rut?.toLowerCase().includes(q) || 
                                st.correo?.toLowerCase().includes(q));
                      }).length === 0 && (
                        <div style={{ padding: '20px 10px', fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center' }}>No se encontraron alumnos coincidentes.</div>
                      )}
                      {!waitlistSearchQuery && (
                        <div style={{ padding: '20px 10px', fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center' }}>Escribe arriba para buscar un alumno...</div>
                      )}
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', padding: '12px', backgroundColor: 'rgba(255, 255, 255, 0.05)', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                      <div>
                        <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: 'var(--text-secondary)' }}>Estudiante seleccionado:</p>
                        <strong style={{ color: 'var(--text-primary)', fontSize: '14px' }}>{formatNombre(manualWaitlistStudent.nombre_completo)}</strong>
                      </div>
                      <button 
                        type="button" 
                        onClick={() => { setManualWaitlistStudent(null); setManualWaitlistElectivo(''); }}
                        style={{ background: 'none', border: 'none', color: '#60a5fa', cursor: 'pointer', fontSize: '12px', textDecoration: 'underline', padding: '4px' }}
                      >
                        Cambiar
                      </button>
                    </div>
                    
                    <div className="form-group">
                      <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Seleccionar Electivo</label>
                      <select
                        value={manualWaitlistElectivo}
                        onChange={(e) => setManualWaitlistElectivo(e.target.value)}
                        required
                        style={{
                          width: '100%',
                          padding: '10px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-color)',
                          backgroundColor: 'var(--bg-input)',
                          color: 'var(--text-primary)',
                          fontSize: '13px'
                        }}
                      >
                        <option value="">-- Seleccione una asignatura --</option>
                        {(() => {
                          const stNivel = getStudentNivelDestino(manualWaitlistStudent.curso_actual) || '3M';
                          const sorted = electives.filter(e => e.nivel_destino === stNivel).sort((a, b) => {
                            const hA = horarios.find(h => String(h.id) === String(a.horario_id))?.orden || 0;
                            const hB = horarios.find(h => String(h.id) === String(b.horario_id))?.orden || 0;
                            if (hA !== hB) return hA - hB;
                            const areaA = areas.find(ar => ar.id === a.area_id)?.nombre || '';
                            const areaB = areas.find(ar => ar.id === b.area_id)?.nombre || '';
                            if (areaA.localeCompare(areaB) !== 0) return areaA.localeCompare(areaB);
                            return a.nombre.localeCompare(b.nombre);
                          });
                          
                          const renderGroup = (nivel) => {
                            return sorted.map(el => {
                              const hor = horarios.find(h => String(h.id) === String(el.horario_id));
                              const hName = hor ? hor.nombre : `H${el.horario_id}`;
                              const areaCode = getAreaCode(el.area_id);
                              return (
                                <option key={el.id} value={el.id}>
                                  [{hName} - Área {areaCode}] {el.nombre}
                                </option>
                              );
                            });
                          };

                          return (
                            <optgroup label={`Asignaturas ${stNivel === '3M' ? '3° Medio' : '4° Medio'}`}>
                              {renderGroup(stNivel)}
                            </optgroup>
                          );
                        })()}
                      </select>
                    </div>
                    
                    <div className="modal-actions" style={{ marginTop: '30px' }}>
                      <button type="button" className="laap-btn-text" onClick={() => {
                        setShowManualWaitlistModal(false);
                        setManualWaitlistStudent(null);
                        setManualWaitlistElectivo('');
                      }} disabled={isSubmittingManualWaitlist}>
                        Cancelar
                      </button>
                      <button type="submit" className="laap-btn-primary" disabled={isSubmittingManualWaitlist || !manualWaitlistElectivo}>
                        {isSubmittingManualWaitlist ? 'Añadiendo...' : 'Añadir a Espera'}
                      </button>
                    </div>
                  </>
                )}
              </form>
            </div>
          </div>
        )}

        {showManualInscriptionModal && (
          <div className="laap-modal-backdrop">
            <div className="laap-modal-card animate-scaleIn" style={{ maxWidth: '600px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
              <div className="modal-header">
                <h2>Inscripción Manual</h2>
                <button className="btn-close-modal" onClick={() => setShowManualInscriptionModal(false)}><MailX size={18} /></button>
              </div>
              <div className="modal-body">
                <div style={{ marginBottom: '20px', padding: '12px', backgroundColor: 'rgba(255, 255, 255, 0.05)', borderRadius: '6px' }}>
                  <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: 'var(--text-secondary)' }}>Estudiante:</p>
                  <strong style={{ color: 'var(--text-primary)', fontSize: '14px' }}>{formatNombre(manualInscriptionStudent?.nombre_completo)}</strong>
                  <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>RUT: {manualInscriptionStudent?.rut} | Curso: {manualInscriptionStudent?.curso_actual}</p>
                </div>

                <div className="form-group">
                  <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Modalidad Educativa</label>
                  <select
                    value={manualInscriptionModalidad}
                    onChange={(e) => {
                      setManualInscriptionModalidad(e.target.value);
                      setManualInscriptionElectivos({});
                    }}
                    style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)' }}
                  >
                    <option value="">-- Seleccione --</option>
                    <option value="tecnico_profesional_gastronomia">Técnico Profesional (Gastronomía)</option>
                    <option value="cientifico_humanista">Científico Humanista</option>
                  </select>
                </div>

                {manualInscriptionModalidad === 'cientifico_humanista' && (() => {
                  const stNivel = getStudentNivelDestino(manualInscriptionStudent?.curso_actual) || '3M';
                  const availableHorarios = horarios.filter(h =>
                    electives.some(e => e.nivel_destino === stNivel && String(e.horario_id) === String(h.id) && e.activo)
                  );

                  return (
                    <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <h4 style={{ margin: 0, color: '#60a5fa', fontSize: '14px' }}>Selección de Electivos ({stNivel})</h4>
                      {availableHorarios.map(h => {
                        const hElectives = electives.filter(e => e.nivel_destino === stNivel && String(e.horario_id) === String(h.id) && e.activo);
                        return (
                          <div key={h.id} className="form-group" style={{ marginBottom: 0 }}>
                            <label style={{ fontSize: '12px' }}>{h.nombre}</label>
                            <select
                              value={manualInscriptionElectivos[h.id] || ''}
                              onChange={(e) => setManualInscriptionElectivos({ ...manualInscriptionElectivos, [h.id]: e.target.value })}
                              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)' }}
                            >
                              <option value="">-- Elija un electivo --</option>
                              {hElectives.map(el => {
                                const areaCode = getAreaCode(el.area_id);
                                return (
                                  <option key={el.id} value={el.id}>[Área {areaCode}] {el.nombre}</option>
                                );
                              })}
                            </select>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}

                <div className="form-group" style={{ marginTop: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    id="manualSendEmail"
                    checked={manualInscriptionSendEmail}
                    onChange={(e) => setManualInscriptionSendEmail(e.target.checked)}
                  />
                  <label htmlFor="manualSendEmail" style={{ fontSize: '13px', cursor: 'pointer', margin: 0 }}>
                    Enviar comprobante por correo automático
                  </label>
                </div>
              </div>
              <div className="modal-actions" style={{ marginTop: '30px' }}>
                <button type="button" className="laap-btn-text" onClick={() => setShowManualInscriptionModal(false)} disabled={isSubmittingManualInscription}>
                  Cancelar
                </button>
                <button 
                  type="button" 
                  className="laap-btn-primary" 
                  onClick={handleManualInscriptionSubmit}
                  disabled={isSubmittingManualInscription || !manualInscriptionModalidad}
                >
                  {isSubmittingManualInscription ? 'Guardando...' : 'Inscribir Alumno'}
                </button>
              </div>
            </div>
          </div>
        )}
        {showAddStudentModal && (
          <div className="laap-modal-backdrop">
            <div className="laap-modal-card animate-scaleIn" style={{ maxWidth: '500px', width: '100%' }}>
              <div className="modal-header">
                <h2>Añadir Estudiante</h2>
                <button className="btn-close-modal" onClick={() => setShowAddStudentModal(false)}><MailX size={18} /></button>
              </div>
              <form onSubmit={handleAddStudent} className="modal-body">
                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 'bold' }}>RUT (Sin puntos, con guión) *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: 12345678-9"
                    value={newStudentData.rut}
                    onChange={(e) => setNewStudentData({ ...newStudentData, rut: e.target.value })}
                    style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)' }}
                  />
                  <small style={{ color: 'var(--text-secondary)' }}>El sistema lo formateará automáticamente (Ej: 12.345.678-9).</small>
                </div>
                
                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Nombre Completo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Juan Pérez"
                    value={newStudentData.nombre_completo}
                    onChange={(e) => setNewStudentData({ ...newStudentData, nombre_completo: e.target.value })}
                    style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)' }}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Correo Institucional</label>
                  <input
                    type="email"
                    placeholder="Ej: juan.perez@colegio.cl"
                    value={newStudentData.correo}
                    onChange={(e) => setNewStudentData({ ...newStudentData, correo: e.target.value })}
                    style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)' }}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '16px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 'bold' }}>Curso Actual *</label>
                  <select
                    required
                    value={newStudentData.curso_actual}
                    onChange={(e) => setNewStudentData({ ...newStudentData, curso_actual: e.target.value })}
                    style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)' }}
                  >
                    <option value="">Seleccione un curso</option>
                    <option value="3° Medio A">3° Medio A</option>
                    <option value="3° Medio B">3° Medio B</option>
                    <option value="3° Medio C">3° Medio C</option>
                    <option value="3° Medio D">3° Medio D</option>
                    <option value="4° Medio A">4° Medio A</option>
                    <option value="4° Medio B">4° Medio B</option>
                    <option value="4° Medio C">4° Medio C</option>
                    <option value="4° Medio D">4° Medio D</option>
                  </select>
                </div>

                <div className="modal-actions" style={{ marginTop: '24px' }}>
                  <button type="button" className="laap-btn-text" onClick={() => setShowAddStudentModal(false)} disabled={isAddingStudent}>
                    Cancelar
                  </button>
                  <button type="submit" className="laap-btn-primary" disabled={isAddingStudent}>
                    {isAddingStudent ? 'Guardando...' : 'Guardar Estudiante'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
// Forzar despliegue
