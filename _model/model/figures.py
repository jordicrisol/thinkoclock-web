"""Gràfics de l'informe (PNG, 200 ppp) a _model/sortida/figures/. Executar després de model.run."""
from __future__ import annotations
import json, os
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

OUT = os.path.join(os.path.dirname(__file__), '..', 'sortida')
FIG = os.path.join(OUT, 'figures')
INK, INK2, GRID = '#191919', '#666666', '#e6e6e6'
BLUE, ORANGE, AQUA, GRAY = '#257de0', '#f47230', '#00b894', '#b4b4b4'
# Colors d'identitat dels partits: els mateixos del simulador (families.ts), per coherència amb l'eina
PARTY = {'PSC': '#d8102a', 'ERC': '#e09b00', 'COM': '#7a3d9c', 'PP': '#1f63c6', 'VOX': '#4f9a2c', 'JUN': '#138f8c',
         'CS': '#e8622a', 'CUP': '#b59b00', 'AC': '#3b4a5e', 'ALH': '#6b7f8e', 'REST': '#8a8780'}
NAME = {'PSC': 'PSC', 'ERC': 'ERC', 'COM': 'Comuns', 'PP': 'PP', 'VOX': 'Vox', 'JUN': 'Junts', 'CS': 'Cs', 'CUP': 'CUP', 'AC': 'Aliança Cat.', 'ALH': 'Alhora', 'REST': 'Altres llistes'}
SEL = 'S2 · Swing generals + autonòmiques'

plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 9, 'axes.edgecolor': GRID, 'axes.labelcolor': INK2,
                     'xtick.color': INK2, 'ytick.color': INK2, 'axes.titlesize': 11, 'axes.titleweight': 'bold',
                     'axes.titlecolor': INK, 'axes.spines.top': False, 'axes.spines.right': False, 'axes.grid': True,
                     'grid.color': GRID, 'grid.linewidth': .6, 'axes.axisbelow': True, 'legend.frameon': False})


def _save(fig, name):
    os.makedirs(FIG, exist_ok=True)
    fig.savefig(os.path.join(FIG, name), dpi=200, bbox_inches='tight', facecolor='white')
    plt.close(fig)


def comparacio_models():
    m = pd.read_csv(os.path.join(OUT, 'matriu_models.csv'), index_col=0).sort_values('MAE (pp)', ascending=False)
    fig, ax = plt.subplots(figsize=(7.5, 5))
    col = [BLUE if i == SEL else (ORANGE if i.startswith('G ·') else (INK2 if i.startswith('A ·') else GRAY)) for i in m.index]
    ax.barh(m.index, m['MAE (pp)'], color=col, height=.62)
    for y, v in enumerate(m['MAE (pp)']):
        ax.text(v + .03, y, f'{v:.2f}', va='center', color=INK, fontsize=8)
    base = m.loc['A · Persistència', 'MAE (pp)']
    ax.axvline(base, color=INK2, lw=1, ls=(0, (3, 3)))
    ax.text(base, len(m) - .3, ' baseline', color=INK2, fontsize=8)
    ax.set_xlim(3, 4.7); ax.grid(axis='y', visible=False)
    ax.set_xlabel('Error absolut mitjà fora de mostra (punts percentuals)')
    ax.set_title('Comparació de models · 8 municipis × 8 municipals (1995–2023)', loc='left')
    _save(fig, '01_comparacio_models.png')


def errors_per_any():
    a = pd.read_csv(os.path.join(OUT, 'error_per_any.csv'), index_col=0)
    fig, ax = plt.subplots(figsize=(7.5, 3.6))
    for m, c, lab in [('A · Persistència', INK2, 'A · Persistència (baseline)'), ('G · Simulador actual (β fixes)', ORANGE, 'G · Simulador actual'), (SEL, BLUE, 'S2 · Model seleccionat')]:
        ax.plot(a.index, a[m], color=c, lw=2, marker='o', ms=5, label=lab)
    ax.set_xticks(a.index); ax.set_ylabel('MAE (pp)'); ax.set_ylim(0, None)
    ax.set_title('Error per convocatòria (validació temporal)', loc='left'); ax.legend(loc='upper left', fontsize=8)
    ax.annotate('2015: irrupció de Cs,\nconfluències i CUP', (2015, a.loc[2015].max()), (2008.2, 6.3), fontsize=8, color=INK2,
                arrowprops=dict(arrowstyle='-', color=INK2, lw=.6))
    _save(fig, '03_errors_per_convocatoria.png')


def observat_estimat():
    bt = pd.read_csv(os.path.join(OUT, 'backtest_detall.csv')); d = bt[bt.model == SEL]
    fig, ax = plt.subplots(figsize=(5, 5))
    for f, g in d.groupby('fam'):
        ax.scatter(g.yhat, g.y, s=16, color=PARTY.get(f, GRAY), alpha=.75, edgecolor='white', lw=.5, label=NAME.get(f, f))
    ax.plot([0, 60], [0, 60], color=INK2, lw=1)
    ax.set_xlim(0, 60); ax.set_ylim(0, 60); ax.set_xlabel('Estimat fora de mostra (%)'); ax.set_ylabel('Observat (%)')
    ax.set_title('Observat vs estimat · model S2', loc='left'); ax.legend(fontsize=7, ncol=2, loc='upper left')
    _save(fig, '04_observat_vs_estimat.png')


def residus():
    bt = pd.read_csv(os.path.join(OUT, 'backtest_detall.csv'))
    fig, ax = plt.subplots(figsize=(6.5, 3.4))
    bins = np.arange(-20, 20.5, 1)
    for m, c in [('A · Persistència', GRAY), (SEL, BLUE)]:
        e = -bt[bt.model == m].err
        ax.hist(e, bins=bins, color=c, alpha=.6 if c == GRAY else .75, label=f'{m.split(" · ")[0]} · desv. típ. {e.std():.1f} pp', edgecolor='white', lw=.6)
    ax.set_xlabel('Observat − estimat (pp)'); ax.set_ylabel('Candidatures'); ax.legend(fontsize=8)
    ax.set_title('Distribució dels residus fora de mostra', loc='left')
    _save(fig, '05_residus.png')


def correlacions(tbl: pd.DataFrame):
    """tbl: fam, transversal, longitudinal (medianes per secció) i agregat."""
    fig, ax = plt.subplots(figsize=(7, 3.6))
    x = np.arange(len(tbl)); w = .38
    ax.bar(x - w / 2 - .01, tbl.transversal, w, color=BLUE, label='Transversal: nivell municipal vs nivell general')
    ax.bar(x + w / 2 + .01, tbl.longitudinal, w, color=ORANGE, label='Longitudinal: canvi municipal vs canvi general')
    ax.set_xticks(x, [NAME.get(f, f) for f in tbl.fam]); ax.set_ylim(-.1, 1); ax.axhline(0, color=INK2, lw=.8)
    ax.set_ylabel('Correlació de Pearson (mediana)'); ax.legend(fontsize=8, loc='upper center', bbox_to_anchor=(.5, -.1), ncol=2)
    ax.set_title('Les generals expliquen on es vota cada partit, no com canvia', loc='left')
    _save(fig, '02_correlacions_transversal_longitudinal.png')


def projeccio(slug='viladecans'):
    p = json.load(open(os.path.join(OUT, f'projeccio2027_{slug}.json')))
    c = p['candidatures']; fams = sorted(c, key=lambda f: -c[f]['pct'])
    fig, ax = plt.subplots(figsize=(6.5, 3.4))
    for i, f in enumerate(fams):
        y = len(fams) - 1 - i
        ax.plot([c[f]['pct_p10'], c[f]['pct_p90']], [y, y], color=PARTY[f], lw=6, alpha=.35, solid_capstyle='round')
        ax.scatter(c[f]['pct'], y, s=60, color=PARTY[f], edgecolor='white', lw=2, zorder=3)
        ax.text(c[f]['pct_p90'] + .8, y, f"{c[f]['pct']:.1f}%  ({c[f]['pct_p10']:.0f}–{c[f]['pct_p90']:.0f})", va='center', fontsize=8, color=INK)
    ax.set_yticks(range(len(fams)), [NAME[f] for f in reversed(fams)]); ax.set_xlim(0, 55); ax.grid(axis='y', visible=False)
    ax.axvline(5, color=INK2, lw=.8, ls=(0, (2, 2))); ax.text(5.3, len(fams) - .55, 'barrera 5%', fontsize=7, color=INK2)
    ax.set_xlabel('% sobre vots vàlids · punt = estimació central · barra = interval predictiu del 80%')
    ax.set_title(f"{p['municipi']} 2027 · estimació del model S2", loc='left')
    _save(fig, f'06_projeccio_{slug}.png')
    # Distribució de regidors de la primera força
    f0 = fams[0]; dist = {int(k): v for k, v in c[f0]['distribucio_regidors'].items()}
    ks = list(range(min(dist), max(dist) + 1))
    fig, ax = plt.subplots(figsize=(6.5, 3.2))
    maj = p['majoria']
    ax.bar(ks, [100 * dist.get(k, 0) for k in ks], color=[PARTY[f0] if k < maj else '#8c0a1b' for k in ks], width=.75)
    for k in ks:
        if dist.get(k, 0) > .02:
            ax.text(k, 100 * dist[k] + .6, f'{100 * dist[k]:.0f}%', ha='center', fontsize=8, color=INK)
    ax.axvline(maj - .5, color='#b8860b', lw=1.5); ax.text(maj - .4, ax.get_ylim()[1] * .9, f'majoria ({maj})', color='#8a6a00', fontsize=8)
    ax.set_xticks(ks); ax.set_xlabel(f'Regidors del {NAME[f0]}'); ax.set_ylabel('% d\'escenaris simulats'); ax.grid(axis='x', visible=False)
    ax.set_title(f"{p['municipi']} 2027 · distribució de regidors del {NAME[f0]} (5.000 simulacions)", loc='left')
    _save(fig, f'07_regidors_{slug}.png')


def calibratge():
    c = pd.read_csv(os.path.join(OUT, 'calibratge_incertesa.csv'))
    fig, ax = plt.subplots(figsize=(5.5, 3.2))
    ax.plot(c.scale, 100 * c.cobertura_vot, color=BLUE, marker='o', lw=2, label='Vot (forces ≥10%)')
    ax.plot(c.scale, 100 * c.cobertura_regidors, color=AQUA, marker='o', lw=2, label='Regidors')
    ax.axhline(80, color=INK2, lw=1, ls=(0, (3, 3))); ax.text(c.scale.min(), 81, 'objectiu 80%', color=INK2, fontsize=8)
    ax.set_xlabel('Factor d\'escala dels errors'); ax.set_ylabel('Cobertura real de l\'interval del 80% (%)'); ax.legend(fontsize=8)
    ax.set_title('Calibratge dels intervals predictius', loc='left')
    _save(fig, '08_calibratge_intervals.png')


def espacial(moran: pd.DataFrame):
    m = moran.groupby('mun').agg(I=('I', 'median'), sig=('p', lambda p: (p < .05).mean())).sort_values('I')
    fig, ax = plt.subplots(figsize=(6, 3.2))
    ax.barh(m.index, m.I, color=[BLUE if i == 'viladecans' else GRAY for i in m.index], height=.6)
    for y, (i, r) in enumerate(m.iterrows()):
        ax.text(r.I + .005, y, f'{r.I:.2f} · {100 * r.sig:.0f}% significatius', va='center', fontsize=8, color=INK)
    ax.set_xlim(0, .6); ax.grid(axis='y', visible=False); ax.set_xlabel('I de Moran dels canvis diferencials per secció (mediana)')
    ax.set_title('Autocorrelació espacial: les seccions no són independents', loc='left')
    _save(fig, '09_diagnostic_espacial.png')


def escala_context(slug='viladecans'):
    """Escala d'hipòtesis acumulades: vots que falten al PSC per al regidor 13 (i 12)."""
    r = pd.read_csv(os.path.join(OUT, f'escenaris_context_{slug}.csv'))
    r = r[r.tipus.isin(['model', 'acumulada'])].reset_index(drop=True)
    labels = ['Model central (S2)', '+ Trasvàs del Baix Llobregat', '+ Fi del desgast (ERC → PSC, 2 pts)',
              '+ Aliança al 4% sense regidor', '+ Efecte alcaldessa +3']
    fig, ax = plt.subplots(figsize=(8, 3.9))
    y = np.arange(len(r))[::-1]
    v13 = r.vots_per_13.clip(lower=0)
    ax.barh(y, v13, color=PARTY['PSC'], height=.55, label='Vots que falten per al regidor 13 (majoria)')
    ax.scatter(r.vots_per_12.clip(lower=0), y, color=INK, s=28, zorder=3, label='Vots que falten per al regidor 12')
    for yi, (_, row) in zip(y, r.iterrows()):
        txt = f"{row.PSC_pct:.1f}% · {int(row.PSC_regidors)} regidors · majoria en el {100 * row.prob_majoria:.0f}% · falten {int(max(row.vots_per_13, 0)):,} vots".replace(',', '.')
        ax.text(max(row.vots_per_13, 0) + 60, yi, txt, va='center', fontsize=8, color=INK)
    ax.set_yticks(y, labels[:len(r)]); ax.set_xlim(0, 6200); ax.grid(axis='y', visible=False)
    ax.set_xlabel('Vots (participació del 59,5%, uns 30.600 vots vàlids)')
    ax.legend(fontsize=8, loc='upper center', bbox_to_anchor=(.4, -.18), ncol=2)
    ax.set_title('Viladecans 2027 · hipòtesis de context acumulades i vots per a la majoria', loc='left')
    _save(fig, f'10_context_{slug}.png')
