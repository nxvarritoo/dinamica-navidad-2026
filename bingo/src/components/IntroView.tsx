import { ArrowRight, Headphones, Music2, Sparkles, Trophy } from 'lucide-react';

interface IntroViewProps {
  songCount: number;
  cardCount: number;
  onBegin: () => void;
  onGoToCards: () => void;
}

export function IntroView({ songCount, cardCount, onBegin, onGoToCards }: IntroViewProps) {
  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-[#C59B38]/35 bg-[#0E3A2D] px-6 py-10 text-white shadow-xl sm:px-12 sm:py-14 lg:px-16 lg:py-16">
      <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full border-[45px] border-[#C59B38]/10" />
      <div className="pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full border-[55px] border-white/5" />

      <div className="relative mx-auto max-w-5xl text-center">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#E5C16C]">
          Olimpiadas navideñas · Primera prueba
        </p>
        <h1 className="mt-4 font-display text-5xl font-black leading-none sm:text-6xl lg:text-7xl">
          Bingo musical <span className="text-[#E5C16C]">navideño</span>
        </h1>
        <p className="mx-auto mt-6 max-w-3xl text-base leading-relaxed text-[#D7E3DD] sm:text-lg">
          Escuchad cada canción, localizadla en vuestro cartón y completadlo antes que los demás.
          El presentador validará cada bingo y registrará el orden de llegada.
        </p>

        <div className="mt-10 grid gap-4 text-left md:grid-cols-3">
          <article className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-sm">
            <Headphones className="h-8 w-8 text-[#E5C16C]" />
            <strong className="mt-4 block text-lg">1. Escuchad</strong>
            <p className="mt-2 text-sm leading-relaxed text-[#D7E3DD]">Las canciones sonarán una a una y pasarán automáticamente al pulsar «Siguiente».</p>
          </article>
          <article className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-sm">
            <Music2 className="h-8 w-8 text-[#E5C16C]" />
            <strong className="mt-4 block text-lg">2. Marcad</strong>
            <p className="mt-2 text-sm leading-relaxed text-[#D7E3DD]">Cada equipo marca en su cartón las canciones que vaya reconociendo.</p>
          </article>
          <article className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-sm">
            <Trophy className="h-8 w-8 text-[#E5C16C]" />
            <strong className="mt-4 block text-lg">3. Cantad bingo</strong>
            <p className="mt-2 text-sm leading-relaxed text-[#D7E3DD]">Los puestos suman 10, 8, 5 y 3 puntos. Si hay empate, ambos equipos reciben los puntos del mismo puesto.</p>
          </article>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={onBegin}
            disabled={songCount === 0}
            className="inline-flex min-h-[58px] items-center gap-3 rounded-2xl bg-[#B91C1C] px-9 py-4 text-lg font-bold shadow-lg transition hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-5 w-5 text-[#FCD34D]" />
            Preparar partida
            <ArrowRight className="h-5 w-5" />
          </button>
          {cardCount === 0 && (
            <button
              type="button"
              onClick={onGoToCards}
              className="min-h-[58px] rounded-2xl border border-[#E5C16C]/55 bg-[#C59B38]/15 px-7 py-4 font-bold text-[#E5C16C] transition hover:bg-[#C59B38] hover:text-[#0E3A2D]"
            >
              Crear cartones primero
            </button>
          )}
        </div>

        <p className="mt-5 text-xs font-semibold text-[#BFD0C9]">
          {songCount} canciones disponibles · {cardCount > 0 ? `${cardCount} cartones conservados` : 'Todavía no hay cartones creados'}
        </p>
      </div>
    </section>
  );
}
