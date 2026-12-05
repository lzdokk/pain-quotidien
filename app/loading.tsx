import BookLoader from '@/components/BookLoader';

/**
 * Pendant le passage d'une page à l'autre : la barre du haut reste en place
 * (elle vit dans le layout) et une Bible dont les pages se tournent s'affiche au centre.
 */
export default function Loading() {
  return (
    <main className="wrap" aria-busy="true">
      <BookLoader page />
    </main>
  );
}
