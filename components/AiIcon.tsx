/** L'icône unique de l'assistant (une bulle de discussion avec une étoile) : partout la même. */
export default function AiIcon({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 3.5h11a3 3 0 013 3v7a3 3 0 01-3 3H11l-4.6 3.6c-.4.3-.9 0-.9-.4v-3.2a3 3 0 01-2.5-3v-7a3 3 0 013-3z" />
      <path d="M12 6.3q.55 2.75 3.3 3.3-2.75.55-3.3 3.3-.55-2.75-3.3-3.3 2.75-.55 3.3-3.3z" fill="currentColor" stroke="none" />
    </svg>
  );
}
