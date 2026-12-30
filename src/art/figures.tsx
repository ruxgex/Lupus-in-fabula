import React from 'react';
import type { RoleId } from '../game/roles';
import { circle, Fill, Line, Mirror, Shape, type Ink } from './ink';

/**
 * Le venti figure del mazzo, disegnate a mezzo busto su una tavola 200x180.
 * La base (y=180) è la linea di taglio: sulla carta la figura è doppia, come
 * nelle piacentine, e la seconda metà è la stessa ruotata di mezzo giro.
 */

function Torso({ ink, collar }: { ink: Ink; collar?: Ink }) {
  return (
    <>
      <Shape ink={ink} d="M22 184L40 142L82 124H118L160 142L178 184Z" />
      <Shape d="M88 104H112V126L100 138L88 126Z" />
      {collar && (
        <Mirror>
          <Shape ink={collar} d="M88 120L100 138L84 152L68 128Z" />
        </Mirror>
      )}
    </>
  );
}

function Face({ eyes = 'open', cheeks = true, mouth = 'M91 108H109' }: {
  eyes?: 'open' | 'shut' | 'sly' | 'wide';
  cheeks?: boolean;
  mouth?: string | null;
}) {
  return (
    <>
      <Shape d="M72 54H128V92L114 119H86L72 92Z" />
      <Fill ink="giallo" d="M102 56H126.4V91.6L113 117.4H102Z" />
      {cheeks && (
        <Mirror>
          <Fill ink="rosso" d={circle(81, 96, 5)} />
        </Mirror>
      )}
      <Line d="M100 72L108 95H98" w={2.8} />
      {eyes === 'open' && (
        <Mirror>
          <Shape d="M77 80Q85 72 93 80Q85 86 77 80Z" w={2.4} />
          <Fill d={circle(85, 80, 3)} />
          <Line d="M76 71L92 70" w={3} />
        </Mirror>
      )}
      {eyes === 'wide' && (
        <Mirror>
          <Shape d={circle(84, 79, 7)} w={2.6} />
          <Fill d={circle(85, 79, 2.6)} />
          <Line d="M75 66L90 63" w={3} />
        </Mirror>
      )}
      {eyes === 'sly' && (
        <Mirror>
          <Fill d="M76 75L94 82Q84 87 76 81Z" />
          <Line d="M75 69L93 75" w={3.4} />
        </Mirror>
      )}
      {eyes === 'shut' && (
        <Mirror>
          <Line d="M77 79Q85 86 93 79" w={2.8} />
          <Line d="M80 84L78 87M85 85.500V89M90 84L92 87" w={1.8} />
        </Mirror>
      )}
      {mouth && <Line d={mouth} w={3.2} />}
    </>
  );
}

const Moustache = () => <Fill d="M100 99Q88 95 78 107Q92 110 100 104Q108 110 122 107Q112 95 100 99Z" />;

const WolfEars = ({ ink = 'nero' as Ink }) => (
  <Mirror>
    <Shape ink={ink} d="M46 64L42 8L82 42Z" />
    <Fill ink="rosso" d="M52 48L50 24L68 40Z" />
  </Mirror>
);

const FIGURES: Record<RoleId, () => React.ReactElement> = {
  contadino: () => (
    <>
      <Line d="M174 184V22M159 20V46Q159 58 174 58Q189 58 189 46V20" w={5} />
      <Torso ink="blu" collar="carta" />
      <Mirror>
        <Shape ink="giallo" d="M52 137L64 132L70 184H56Z" />
      </Mirror>
      <Face mouth={null} />
      <Moustache />
      <Shape ink="giallo" d="M66 48Q70 12 100 12Q130 12 134 48Z" />
      <Fill ink="rosso" d="M66.500 38H133.500L134 48H66Z" />
      <Shape ink="giallo" d="M28 60Q100 26 172 60Q100 72 28 60Z" />
      <Line d="M48 57L62 53M138 53L152 57M84 55L88 50M112 50L116 55" w={2} />
    </>
  ),

  lupo_mannaro: () => (
    <>
      <Torso ink="rosso" collar="carta" />
      <WolfEars />
      <Shape ink="nero" d="M100 36L134 42L162 66L186 98L158 98L166 118L138 114L122 160H78L62 114L34 118L42 98L14 98L38 66L66 42Z" />
      <Mirror>
        <Line ink="carta" d="M36 90L54 82M50 108L64 98M70 50L78 60M86 44L90 56" w={2.6} />
        <Fill ink="giallo" d="M54 70L90 86Q72 96 58 84Z" />
        <Fill d={circle(75, 84, 3.4)} />
        <Line ink="carta" d="M50 62L92 80" w={2.6} />
      </Mirror>
      <Shape ink="rosso" d="M72 118L100 108L128 118L120 160L100 170L80 160Z" />
      <Fill ink="carta" d="M74 118L82 136L90 114ZM126 118L118 136L110 114ZM92 113L96 124L100 111ZM108 113L104 124L100 111ZM82 160L88 144L95 166ZM118 160L112 144L105 166Z" />
      <Shape ink="carta" d="M88 88H112L122 114L100 106L78 114Z" />
      <Fill d="M86 90H114L108 104H92Z" />
    </>
  ),

  veggente: () => (
    <>
      <Shape ink="blu" d="M100 6Q152 18 152 86L176 184H24L48 86Q48 18 100 6Z" />
      <Shape ink="rosso" d="M100 24Q138 34 136 88L122 130H78L64 88Q62 34 100 24Z" />
      <Face eyes="shut" />
      <Fill ink="nero" d="M72 56Q100 30 128 56L100 48Z" />
      <Shape ink="giallo" d={circle(100, 160, 27)} />
      <Shape d="M80 160Q100 140 120 160Q100 180 80 160Z" w={2.8} />
      <Fill d={circle(100, 160, 7)} />
      <Mirror>
        <Shape d="M52 184L58 158L70 146L74 152L68 164L76 162L74 184Z" w={2.8} />
      </Mirror>
    </>
  ),

  guardia: () => (
    <>
      <Line d="M28 184V14" w={5} />
      <Shape d="M28 8L40 34L58 28V60L40 54L28 66L16 40Z" />
      <Torso ink="blu" />
      <Line d="M52 150H148M46 164H154M94 138V184M106 138V184" w={2} />
      <Shape ink="rosso" d="M96 22Q92 -4 122 2Q150 8 150 44Q136 24 104 24Z" />
      <Face mouth="M90 109H110" />
      <Shape ink="giallo" d="M64 62Q62 18 100 16Q138 18 136 62V124L120 112V68H108V98H92V68H80V112L64 124Z" />
      <Line d="M100 18V64" w={2.6} />
      <Mirror>
        <Fill d={circle(72, 76, 2.4)} />
        <Fill d={circle(72, 100, 2.4)} />
      </Mirror>
    </>
  ),

  cacciatore: () => (
    <>
      <Torso ink="verde" collar="giallo" />
      <Shape ink="giallo" d="M196 60L184 48L118 150L134 164Z" />
      <Line d="M190 54L150 114" w={7} />
      <Face mouth={null} eyes="sly" />
      <Shape ink="rosso" d="M70 88L86 98H114L130 88L122 128L100 146L78 128Z" />
      <Line d="M92 108H108M88 118L92 130M100 118V134M112 118L108 130" w={2.4} />
      <Shape ink="verde" d="M64 52Q72 10 96 18Q112 6 134 52Z" />
      <Shape ink="verde" d="M40 58Q100 40 160 50Q150 66 100 62Q60 60 40 58Z" />
      <Shape ink="rosso" d="M124 46Q128 10 166 2Q160 34 132 48Z" />
      <Line d="M130 42Q142 22 158 10" w={2} />
    </>
  ),

  mitomane: () => (
    <>
      <Torso ink="rosso" />
      <Shape d="M54 126L66 118L78 126L89 118L100 126L111 118L122 126L134 118L146 126L132 146L118 138L100 150L82 138L68 146Z" />
      <Face eyes="wide" mouth="M84 104Q98 118 114 106" />
      <Shape ink="giallo" d="M97 82L192 88Q198 94 190 98L97 100Z" />
      <Line d="M150 88V98M126 87V99" w={2} />
      <Shape ink="verde" d="M190 88Q188 74 198 70Q202 82 193 90Z" w={2.4} />
      <Shape ink="blu" d="M66 56L112 0L134 56Q100 46 66 56Z" />
      <Shape d={circle(112, 6, 8)} />
    </>
  ),

  civetta: () => (
    <>
      <Shape ink="blu" d="M100 34L46 8L42 62Q22 120 34 184H166Q178 120 158 62L154 8Z" />
      <Mirror>
        <Shape ink="nero" d="M40 92Q12 130 22 184H52Q34 140 40 92Z" />
        <Shape d={circle(72, 70, 31)} />
        <Shape ink="giallo" d={circle(74, 70, 19)} />
        <Fill d={circle(77, 70, 9)} />
        <Fill ink="carta" d={circle(80, 66, 2.6)} />
      </Mirror>
      <Shape ink="rosso" d="M100 72L112 92L100 114L88 92Z" />
      {[126, 146, 166].map((y, r) => (
        <Line key={y} d={r % 2 ? `M66 ${y}l9 9l9 -9M91 ${y}l9 9l9 -9M116 ${y}l9 9l9 -9` : `M78 ${y}l9 9l9 -9M104 ${y}l9 9l9 -9`} w={2.8} />
      ))}
    </>
  ),

  bardo: () => (
    <>
      <Torso ink="verde" collar="giallo" />
      <Fill d="M66 60Q56 104 74 112L78 60ZM134 60Q144 104 126 112L122 60Z" />
      <Face eyes="shut" mouth={null} />
      <Shape ink="rosso" d={circle(100, 109, 6)} w={2.8} />
      <Shape ink="rosso" d="M58 56Q62 16 118 22Q156 28 142 52Q100 38 58 56Z" />
      <Shape d="M130 32Q154 -6 188 8Q170 34 134 42Z" />
      <Line d="M136 38Q156 16 180 10" w={2} />
      <Line d="M118 154L186 114M178 106L192 124" w={7} />
      <Shape ink="giallo" d="M44 172Q44 140 80 140Q106 140 122 154Q108 184 76 188H50Z" />
      <Fill d={circle(82, 162, 8)} />
      <Line d="M60 166L122 150" w={2} />
      <Line d="M24 70V46L40 42V64" w={3} />
      <Fill d={`${circle(20, 71, 5)} ${circle(36, 65, 5)}`} />
    </>
  ),

  druido: () => (
    <>
      <Mirror>
        <Line d="M80 44Q58 34 56 6M66 30Q46 32 34 14M57 14L68 2" w={6} />
      </Mirror>
      <Torso ink="verde" />
      <Face mouth={null} />
      <Shape d="M70 86Q82 104 100 100Q118 104 130 86L134 128L118 160L108 152L100 184L92 152L82 160L66 128Z" />
      <Line d="M92 113H108M82 116L86 140M118 116L114 140M100 122V150" w={2.4} />
      <Mirror>
        <Shape ink="verde" d="M100 46Q80 30 62 48Q78 62 100 54Z" w={2.8} />
        <Line d="M70 48L94 50" w={1.8} />
      </Mirror>
      <Shape ink="rosso" d={circle(100, 48, 6)} w={2.6} />
      <Line d="M178 184V70Q178 48 162 52Q150 58 160 68" w={5} />
    </>
  ),

  sindaco: () => (
    <>
      <Torso ink="nero" collar="carta" />
      <Shape ink="verde" d="M46 140L60 134L128 184H104Z" w={2.4} />
      <Shape d="M60 134L72 129L146 184H128Z" w={2.4} />
      <Shape ink="rosso" d="M72 129L84 126L164 184H146Z" w={2.4} />
      <Face mouth={null} />
      <Fill d="M72 80L78 92V108L72 92ZM128 80L122 92V108L128 92Z" />
      <Moustache />
      <Line d="M78 107Q70 108 70 100M122 107Q130 108 130 100" w={3} />
      <Shape ink="nero" d="M70 52L64 4H136L130 52Z" />
      <Fill ink="rosso" d="M68.500 38H131.500L130 50H70Z" />
      <Shape ink="nero" d="M46 56Q100 42 154 56Q100 66 46 56Z" />
      <Shape ink="giallo" d={circle(142, 158, 9)} w={2.6} />
    </>
  ),

  immortale: () => (
    <>
      <Torso ink="giallo" />
      <Face eyes="shut" mouth="M88 107Q100 116 112 107" />
      <Shape d="M68 60Q62 26 100 24Q138 26 132 60L122 50L112 58L100 48L88 58L78 50Z" />
      {/* frecce, coltelli: niente da fare */}
      <Line d="M74 158L24 118" w={4.4} />
      <Shape ink="rosso" d="M24 118L8 116L20 104L34 112L36 128Z" w={2.6} />
      <Line d="M128 162L182 132" w={4.4} />
      <Shape ink="rosso" d="M182 132L196 134L192 118L176 124L172 138Z" w={2.6} />
      <Shape d="M114 34L126 -2L140 2L128 40Z" w={2.8} />
      <Shape ink="blu" d="M100 26L144 42L140 50L98 34Z" w={2.8} />
      <Line d="M94 148V176M106 148V176" w={2} />
    </>
  ),

  fenice: () => (
    <>
      <Mirror>
        <Shape ink="rosso" d="M88 96Q58 92 44 60Q34 34 40 4Q22 30 18 62Q6 54 4 40Q-4 84 22 110Q14 112 6 108Q22 142 78 142Z" />
        <Shape ink="giallo" d="M86 106Q62 104 50 82Q46 108 60 122Q50 126 42 122Q56 144 84 140Z" />
        <Line d="M32 34Q30 58 40 76M20 78Q26 92 38 100" w={2.4} />
      </Mirror>
      <Shape ink="giallo" d="M100 46Q124 60 122 104Q122 150 100 168Q78 150 78 104Q76 60 100 46Z" />
      <Shape ink="rosso" d="M100 8L110 30L128 22L118 46Q124 74 100 88Q76 74 82 46L72 22L90 30Z" />
      <Mirror>
        <Shape d={circle(90, 52, 5.5)} w={2.4} />
        <Fill d={circle(91, 52, 2)} />
      </Mirror>
      <Shape ink="nero" d="M94 60H106L100 78Z" />
      <Line d="M90 104l10 9l10 -9M88 122l12 10l12 -10M92 142l8 7l8 -7" w={2.6} />
      <Shape ink="rosso" d="M44 184Q40 166 54 156Q56 168 66 170Q66 154 82 150Q82 164 92 170Q94 160 100 154Q106 160 108 170Q118 164 118 150Q134 154 134 170Q144 168 146 156Q160 166 156 184Z" />
    </>
  ),

  kamikaze: () => (
    <>
      <Torso ink="giallo" collar="rosso" />
      <Mirror>
        <Shape ink="rosso" d="M58 146H72V184H58Z" w={2.8} />
        <Line d="M65 146V138" w={2.4} />
      </Mirror>
      <Face eyes="wide" mouth={null} />
      <Shape d="M84 101H116L110 114H90Z" w={2.8} />
      <Line d="M92 102V113M100 102V113M108 102V113" w={2} />
      <Shape ink="nero" d="M64 58Q58 14 100 12Q142 14 136 58Q100 48 64 58Z" />
      <Line ink="carta" d="M76 40Q78 26 92 22" w={4} />
      <Shape ink="blu" d="M90 14L92 4H110L112 14Z" w={2.6} />
      <Line d="M101 4Q104 -10 124 -4Q140 2 150 -4" w={3.4} />
      <Shape ink="giallo" d="M152 -20L157 -9L168 -12L163 -2L172 6L160 7L158 18L150 9L140 14L143 3L134 -5L146 -7Z" w={2.6} />
    </>
  ),

  matto: () => (
    <>
      <Torso ink="blu" />
      <Fill ink="rosso" d="M102 126H118L158 142L176 182H102Z" />
      <Shape ink="giallo" d="M50 124L72 120L100 126L128 120L150 124L140 152L122 138L112 158L100 142L88 158L78 138L60 152Z" />
      <Face eyes="wide" mouth={null} />
      <Shape ink="rosso" d="M82 100Q100 108 118 100Q114 118 100 118Q86 118 82 100Z" w={2.8} />
      <Shape ink="rosso" d="M100 58Q76 50 66 62Q58 30 30 40Q18 46 22 62Q2 38 24 18Q60 0 100 34Z" />
      <Shape ink="blu" d="M100 58Q124 50 134 62Q142 30 170 40Q182 46 178 62Q198 38 176 18Q140 0 100 34Z" />
      <Mirror>
        <Shape ink="giallo" d={circle(22, 70, 9)} w={2.8} />
        <Line d="M22 70V77" w={2.2} />
      </Mirror>
    </>
  ),

  sosia: () => (
    <>
      <Shape ink="blu" d="M100 184H22L40 142L82 124H100Z" />
      <Shape ink="rosso" d="M100 184H178L160 152L118 136H100Z" />
      <g>
        <Shape d="M100 40H72V92L86 119H100Z" />
        <Line d="M100 72L92 95H100" w={2.8} />
        <Shape d="M77 80Q85 72 93 80Q85 86 77 80Z" w={2.4} />
        <Fill d={circle(85, 80, 3)} />
        <Line d="M76 71L92 70M91 104Q95 110 100 110" w={3} />
        <Fill ink="rosso" d={circle(81, 96, 5)} />
        <Shape ink="nero" d="M100 18Q62 16 60 66L74 58Q84 46 100 48Z" />
      </g>
      <g transform="translate(0 14)">
        <Shape ink="giallo" d="M100 40H128V92L114 119H100Z" />
        <Line d="M100 72L108 95H100" w={2.8} />
        <Fill d="M106 82L124 75V81Q116 87 106 82Z" />
        <Line d="M107 75L125 69M100 108Q106 108 110 103" w={3} />
        <Shape ink="rosso" d="M100 18Q138 16 140 66L126 58Q116 46 100 48Z" />
      </g>
      <Line d="M100 2V184" w={3.6} />
    </>
  ),

  prostituta: () => (
    <>
      <Torso ink="rosso" />
      <Shape d="M60 134L82 124H118L140 134L100 160Z" />
      <Shape ink="nero" d="M100 10Q124 -2 134 20Q152 34 140 58Q148 84 134 104L124 60H76L66 104Q52 84 60 58Q48 34 66 20Q76 -2 100 10Z" />
      <Face eyes="open" cheeks={false} mouth={null} />
      <Fill d="M72 56Q96 66 128 50V54H72Z" />
      <Shape ink="rosso" d={circle(134, 36, 12)} w={2.8} />
      <Line d="M128 38Q134 28 140 36Q138 44 132 41" w={2} />
      <Shape ink="giallo" d="M100 184L30 128Q38 104 60 98Q100 84 140 98Q162 104 170 128Z" />
      <Line d="M100 180L48 108M100 180L68 97M100 180L89 92M100 180L111 92M100 180L132 97M100 180L152 108" w={2.4} />
      <Fill ink="rosso" d="M33 126Q41 107 61 101Q100 88 139 101Q159 107 167 126L160 131Q152 116 137 111Q100 99 63 111Q48 116 40 131Z" />
    </>
  ),

  figlio_dei_lupi: () => (
    <>
      <WolfEars ink="blu" />
      <Shape ink="blu" d="M100 20Q148 24 156 76L172 184H28L44 76Q52 24 100 20Z" />
      <Mirror>
        <Fill ink="giallo" d="M64 44L86 54Q74 60 66 54Z" />
        <Line d="M44 110L58 118M40 134L56 142M37 158L53 166" w={2.6} />
      </Mirror>
      <Fill d="M88 62H112L100 74Z" />
      <Fill ink="carta" d="M66 72L72 90L80 72ZM134 72L128 90L120 72Z" />
      <Shape d="M72 84Q100 70 128 84V122Q120 146 100 148Q80 146 72 122Z" />
      <Fill ink="giallo" d="M102 78Q118 78 126 85V121Q119 143 102 146Z" />
      <Mirror>
        <Fill d={circle(86, 108, 4.4)} />
        <Fill ink="rosso" d={circle(81, 122, 5)} />
        <Line d="M80 97L91 98" w={2.6} />
      </Mirror>
      <Line d="M100 110L104 121H98M92 131Q100 137 108 131" w={2.6} />
      <Fill d="M84 80L94 92L100 78L108 92L116 80Z" />
    </>
  ),

  assassino: () => (
    <>
      <Shape ink="nero" d="M16 184L36 134L76 112H124L164 134L184 184Z" />
      <Face eyes="sly" cheeks={false} mouth={null} />
      <Shape ink="rosso" d="M66 90Q100 104 134 90L140 128L100 156L60 128Z" />
      <Line d="M76 108Q100 120 124 108M74 124Q100 138 126 124" w={2.4} />
      <Shape ink="nero" d="M68 54Q66 14 100 14Q134 14 132 54Z" />
      <Shape ink="nero" d="M22 50Q100 66 178 50Q168 74 100 74Q32 74 22 50Z" />
      <Line ink="rosso" d="M70 48Q100 55 130 48" w={6} />
      <Shape d="M160 118V46L170 26L180 46V118Z" />
      <Line d="M170 44V112" w={2.2} />
      <Shape ink="giallo" d="M148 116H192V128H148Z" w={2.8} />
      <Shape ink="rosso" d="M162 128H178V160H162Z" w={2.8} />
      <Shape d="M152 136H188V160H152Z" w={2.8} />
      <Line d="M161 137V159M170 137V159M179 137V159" w={2} />
    </>
  ),

  vampiro: () => (
    <>
      <Mirror>
        <Shape ink="rosso" d="M100 184L82 122L40 60Q22 120 14 184Z" />
        <Shape ink="nero" d="M40 60Q22 120 8 184H34Q34 120 52 78Z" />
      </Mirror>
      <Shape d="M82 122H118L108 184H92Z" />
      <Shape ink="nero" d="M100 132L80 122V144ZM100 132L120 122V144Z" w={2.6} />
      <Shape d="M72 46H128V92L112 126H88L72 92Z" />
      <Fill ink="blu" d="M104 48H126.400V91.600L111 124H104Z" />
      <Mirror>
        <Fill ink="rosso" d="M75 77L93 82Q84 88 76 83Z" />
        <Line d="M74 69L94 77" w={3.6} />
      </Mirror>
      <Line d="M100 74L107 96H98" w={2.8} />
      <Fill d="M84 104H116L112 109H88Z" />
      <Fill ink="rosso" d="M90 118L93 130L96 118Z" />
      <Shape d="M88 107H95L91.500 119Z" w={1.8} />
      <Shape d="M105 107H112L108.500 119Z" w={1.8} />
      <Shape ink="nero" d="M100 66L84 48L70 74Q56 16 100 14Q144 16 130 74L116 48Z" />
    </>
  ),

  veggente_supremo: () => (
    <>
      <Line d="M100 24V2M60 32L48 12M140 32L152 12M30 62L10 50M170 62L190 50M22 98H2M178 98H198" w={5} ink="nero" />
      <Shape ink="giallo" d="M100 20Q160 30 160 96L180 184H20L40 96Q40 30 100 20Z" />
      <Shape ink="blu" d="M38 88Q100 26 162 88Q100 146 38 88Z" />
      <Shape d="M50 88Q100 42 150 88Q100 132 50 88Z" />
      <Shape ink="rosso" d={circle(100, 87, 21)} />
      <Fill d={circle(100, 87, 10)} />
      <Fill ink="carta" d={circle(106, 80, 3.6)} />
      {/* il dito sulle labbra che non ci sono */}
      <Shape d="M92 184V136Q92 128 100 128Q108 128 108 136V160H132V184Z" />
      <Line d="M116 161V184M124 161V184M96 137H104" w={2} />
    </>
  ),
};

/** Mezza figura, 200x180 (con un po' d'aria sopra per cappelli e scintille). */
export function RoleFigure({ role, className = '' }: { role: RoleId; className?: string }) {
  return (
    <svg viewBox="0 -22 200 206" className={className} aria-hidden="true">
      {FIGURES[role]()}
    </svg>
  );
}

/** Figura doppia, come su una carta vera: sopra dritta, sotto capovolta. */
export function DoubleFigure({ top, bottom = top, className = '' }: { top: RoleId; bottom?: RoleId; className?: string }) {
  return (
    <svg viewBox="0 -24 200 416" className={className} aria-hidden="true">
      <g>{FIGURES[top]()}</g>
      <g transform="rotate(180 100 184)">{FIGURES[bottom]()}</g>
      <path d="M-20 184H220" stroke="var(--i-nero)" strokeWidth="3.2" />
    </svg>
  );
}
