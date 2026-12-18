'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';

function messageErreur(code?: string) {
  switch (code) {
    case 'invalid_credentials':
      return 'Email ou mot de passe incorrect.';
    case 'user_already_exists':
      return 'Un compte existe déjà avec cet email. Connecte-toi plutôt.';
    case 'weak_password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Trop d’inscriptions en ce moment. Réessaie dans quelques minutes.';
    case 'email_not_confirmed':
      return 'Confirme d’abord ton adresse avec le lien reçu par mail.';
    default:
      return 'Une erreur est survenue. Réessaie.';
  }
}

export default function SignIn({ user, onDone, debutInscription }: {
  user?: any;
  /** Appelé après connexion / inscription (sinon la page se recharge). */
  onDone?: () => void;
  /** Ouvrir directement sur « Créer mon compte ». */
  debutInscription?: boolean;
}) {
  const [mode, setMode] = useState<'login' | 'signup'>(debutInscription ? 'signup' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  if (user) {
    const initial = user.email?.[0]?.toUpperCase() ?? '?';
    return (
      <div className="signin">
        <h3>Ton compte</h3>
        <p className="muted">Connecté en tant que {user.email}</p>
        <button
          className="btn"
          style={{ marginTop: 12 }}
          onClick={async () => { await supabase.auth.signOut(); location.reload(); }}
        >
          Se déconnecter
        </button>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) { setError(messageErreur(error.code)); return; }
      if (onDone) { onDone(); return; }
      location.reload();
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password });
      setLoading(false);
      if (error) { setError(messageErreur(error.code)); return; }
      // Confirmation par mail désactivée dans Supabase : le compte est ouvert tout de suite.
      if (data.session) { if (onDone) { onDone(); return; } location.reload(); return; }
      setSent(true);
    }
  };

  return (
    <div className="signin">
      <h3>Ton carnet de bord</h3>
      <p className="muted">
        Tes notes, tes versets surlignés, ton carnet de méditation et ta progression dans la Bible, retrouvés sur tous tes appareils.
      </p>

      {sent ? (
        <p className="muted" style={{ marginTop: 16 }}>
          Compte créé. Vérifie ta boîte mail pour confirmer ton adresse, puis connecte-toi.
        </p>
      ) : (
        <form onSubmit={submit} style={{ marginTop: 12 }}>
          <input className="field" type="email" required placeholder="ton@email.fr"
                 value={email} onChange={e => setEmail(e.target.value)} />
          <input className="field" type="password" required minLength={6} placeholder="Mot de passe"
                 value={password} onChange={e => setPassword(e.target.value)}
                 style={{ marginTop: 8 }} />

          {error && <p className="muted" style={{ color: '#b3413a', marginTop: 8 }}>{error}</p>}

          <button className="btn primary" type="submit" disabled={loading} style={{ marginTop: 8 }}>
            {loading ? 'Un instant...' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
          </button>

          <button
            type="button"
            className="btn"
            style={{ marginTop: 8 }}
            onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); }}
          >
            {mode === 'login' ? "Pas encore de compte ? S'inscrire" : 'Déjà un compte ? Se connecter'}
          </button>
        </form>
      )}

      <p className="fine">
        Aucune donnée revendue, aucun traceur publicitaire. Tu peux tout supprimer en un clic.
      </p>
    </div>
  );
}
