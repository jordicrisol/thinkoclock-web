"""Bateria de models competidors · motor estadístic Think O'Clock.

Tots reben el mateix panel (model/panel.py) i NOMÉS files d'entrenament de municipals anteriors a l'any objectiu.
Interfície: M().fit(train) → self ; .predict(test) → np.array de % sobre vàlids per fila (abans de normalitzar).
Les files de `test` són (municipi, municipal objectiu, família) amb ran==True (l'oferta electoral es coneix abans).
Candidatures noves (ran_prev False): model d'entrada comú = ràtio mediana municipal/general de l'entrenament,
excepte el model G, que reprodueix les ràtios del simulador actual.

Senyals de canvi supramunicipal (variables explicatives, totes anteriors a la municipal objectiu):
  dg  = darrera general − darrera general anterior a la municipal precedent
  dgn = darrera general − general més propera a la municipal precedent (la definició del simulador v1.0)
  dgi = darrera general − general interpolada a la data de la municipal precedent
  dan = el mateix amb les autonòmiques (la més propera a la municipal precedent)
"""
from __future__ import annotations
import numpy as np
import pandas as pd
from sklearn.linear_model import RidgeCV

FAMS = ['PSC', 'ERC', 'JUN', 'COM', 'PP', 'CS', 'VOX', 'CUP', 'AC', 'ALH']


def _f(x, d=0.0):
    try:
        return float(x) if x is not None and np.isfinite(x) else d
    except TypeError:
        return d


def _prep(d: pd.DataFrame) -> pd.DataFrame:
    d = d.copy()
    for c in ['dg', 'dgn', 'dgi', 'dan', 'da']:
        d[c] = d[c].fillna(0)
    d['gap'] = (d.g - d.m_prev).fillna(0)
    d['gap_a'] = (d.a - d.m_prev).fillna(0)
    d['gap_e'] = (d.eu - d.m_prev).fillna(0)
    d['inc_f'] = d.inc.astype(float)
    d['dturn'] = (d.turn_g - d.turn_prev).fillna(0)
    return d


def _fitted(train):
    return _prep(train[(train.ran == True) & (train.ran_prev == True) & train.y.notna() & train.m_prev.notna()])


class Base:
    name = 'base'

    def fit(self, train):
        e = train[(train.ran == True) & (train.ran_prev == False) & (train.g > 0.5)]
        r = (e.y / e.g)
        self.entry = r.groupby(e.fam).median().to_dict()
        self.entry_glob = float(r.median()) if len(r) else 0.8
        return self

    def entry_pred(self, r):
        g = _f(r.g) or _f(r.a)
        return self.entry.get(r.fam, self.entry_glob) * g

    def pred_row(self, r):
        return r.m_prev

    def predict(self, test):
        t = _prep(test)
        return np.clip(np.array([self.entry_pred(r) if not r.ran_prev else self.pred_row(r) for _, r in t.iterrows()], float), 0, None)


class A_Persistencia(Base):
    """A · Baseline: el resultat de la municipal anterior (per família)."""
    name = 'A · Persistència'


class G_SimuladorActual(Base):
    """G · Simulador v1.0 reproduït: Municipal_prev + β·(General recent − General més propera a la municipal anterior).
    β i ràtios del briefing, sense efecte Olga ni ajustos manuals (no es recalibra retrospectivament)."""
    name = 'G · Simulador actual (β fixes)'
    BETA = {'PSC': .10, 'ERC': .25, 'COM': .90, 'PP': .75, 'VOX': .90, 'JUN': .70, 'CS': .70, 'CUP': .80}
    RATIO = {'PSC': .9, 'ERC': 1.5, 'COM': .6, 'PP': .65, 'VOX': .95, 'JUN': 1.1, 'CS': .8, 'CUP': .8}

    def entry_pred(self, r):
        return self.RATIO.get(r.fam, 0.9) * (_f(r.g) or _f(r.a))

    def pred_row(self, r):
        return r.m_prev + self.BETA.get(r.fam, 0.9) * r.dgn


class S_Swing(Base):
    """S(senyal) · Swing parcial estimat: Δy = β_f · senyal, β_f per mínims quadrats sense constant,
    encongit cap al β comú (pes equivalent a λ observacions amb senyal típic de 10 punts)."""
    lam = 10.0

    def __init__(self, sig='dgi'):
        self.sig = sig
        self.name = f'S · Swing estimat ({sig})'

    def fit(self, train):
        super().fit(train)
        t = _fitted(train)
        x, y = t[self.sig].values, t.dy.values
        self.b0 = float((x * y).sum() / max((x * x).sum(), 1e-9))
        self.b = {}
        for f, q in t.groupby('fam'):
            xx, yy = q[self.sig].values, q.dy.values
            self.b[f] = float(((xx * yy).sum() + self.lam * 100 * self.b0) / ((xx * xx).sum() + self.lam * 100))
        return self

    def pred_row(self, r):
        return r.m_prev + self.b.get(r.fam, self.b0) * r[self.sig]


class B_OLS(Base):
    """B · Regressió lineal múltiple per família (nivells): y = b0 + b1·m_prev + b2·g + b3·gi + b4·a + b5·inc."""
    name = 'B · OLS per família'
    X = ['m_prev', 'g', 'gi', 'a', 'inc_f']

    def fit(self, train):
        super().fit(train)
        t = _fitted(train)
        for c in self.X:
            t[c] = t[c].fillna(t['m_prev'])
        self.coef = {}
        for f, q in t.groupby('fam'):
            if len(q) >= 3 * len(self.X):
                A = np.c_[np.ones(len(q)), q[self.X].values.astype(float)]
                self.coef[f] = np.linalg.lstsq(A, q.y.values, rcond=None)[0]
        return self

    def pred_row(self, r):
        c = self.coef.get(r.fam)
        if c is None:
            return r.m_prev
        x = np.r_[1, [_f(r[k], r.m_prev) for k in self.X]]
        return float(x @ c)


class C_PanelFE(Base):
    """C · Panel amb efectes fixos de municipi i família: Δy = α_mun + α_fam + β·dgi + γ·dan + δ·inc (pooled).
    Els efectes temporals comuns no es poden projectar (són desconeguts en el moment de predir)."""
    name = 'C · Panel efectes fixos'

    def fit(self, train):
        super().fit(train)
        t = _fitted(train)
        self.muns = sorted(t.mun.unique()); self.fams = sorted(t.fam.unique())
        X = self._X(t)
        self.w = np.linalg.solve(X.T @ X + 1.0 * np.eye(X.shape[1]), X.T @ t.dy.values)
        return self

    def _X(self, t):
        M = np.array([[m == u for u in self.muns] for m in t.mun], float)
        F = np.array([[m == u for u in self.fams] for m in t.fam], float)
        return np.c_[M, F, t.dgi.values.astype(float), t.dan.values.astype(float), t.inc_f.values.astype(float)]

    def pred_row(self, r):
        return r.m_prev + float(self._X(pd.DataFrame([r]))[0] @ self.w)


class D_Ridge(Base):
    """D · Ridge per família sobre canvis amb tots els senyals; α triat amb CV temporal interna (per any, mai aleatòria)."""
    name = 'D · Ridge'
    X = ['dg', 'dgn', 'dgi', 'dan', 'gap', 'gap_a', 'gap_e', 'inc_f', 'dturn', 'm_prev']

    def fit(self, train):
        super().fit(train)
        t = _fitted(train)
        self.m = {}
        for f, q in t.groupby('fam'):
            years = sorted(q.year.unique())
            if len(years) < 4:
                continue
            X = q[self.X].values.astype(float); mu, sd = X.mean(0), X.std(0) + 1e-9
            yr = q.year.values
            cv = [(np.where(yr < y)[0], np.where(yr == y)[0]) for y in years[2:]]
            self.m[f] = (RidgeCV(alphas=np.logspace(-1, 4, 30), cv=cv).fit((X - mu) / sd, q.dy.values), mu, sd)
        return self

    def pred_row(self, r):
        if r.fam not in self.m:
            return r.m_prev
        m, mu, sd = self.m[r.fam]
        return r.m_prev + float(m.predict(((np.array([_f(r[k]) for k in self.X]) - mu) / sd)[None])[0])


class E_Jerarquic(Base):
    """E · Multinivell (Bayes empíric): Δy = β_{f,mun}·dgi + u_mun, amb β_{f,mun} ~ N(β_f, 0,15²), β_f ~ N(β, 0,25²),
    u_mun ~ N(0, 1). Estimació per encongiment (mitjana posterior amb priors normals); β i σ² de l'entrenament."""
    name = 'E · Jeràrquic (Bayes empíric)'
    sig = 'dgi'

    def fit(self, train):
        super().fit(train)
        t = _fitted(train)
        x, y = t[self.sig].values, t.dy.values
        sxx = (x * x).sum()
        self.b = float((x * y).sum() / sxx) if sxx > 0 else 0.0
        s2 = float((y - self.b * x).var()) or 1.0
        self.bf, self.bfm, self.u = {}, {}, {}
        for f, q in t.groupby('fam'):
            xx = q[self.sig].values; rr = q.dy.values; sx = (xx * xx).sum()
            pd_, pp = sx / s2, 1 / 0.25 ** 2
            self.bf[f] = (pd_ * ((xx * rr).sum() / sx if sx > 0 else self.b) + pp * self.b) / (pd_ + pp)
        for (f, m), q in t.groupby(['fam', 'mun']):
            xx = q[self.sig].values; rr = q.dy.values; sx = (xx * xx).sum()
            pd_, pp = sx / s2, 1 / 0.15 ** 2
            bh = (xx * rr).sum() / sx if sx > 0 else self.bf[f]
            self.bfm[(f, m)] = (pd_ * bh + pp * self.bf[f]) / (pd_ + pp)
        for m, q in t.groupby('mun'):
            rr = q.dy.values - np.array([self.bfm[(f, m)] for f in q.fam]) * q[self.sig].values
            self.u[m] = float(rr.sum() / (len(rr) + s2 / 1.0))
        return self

    def pred_row(self, r):
        b = self.bfm.get((r.fam, r.mun), self.bf.get(r.fam, self.b))
        return r.m_prev + b * r[self.sig] + self.u.get(r.mun, 0.0)


class F_Composicional(Base):
    """F · Composicional (logit multinomial uniforme): log ŷ_f = log m_prev_f + κ·[log g_f − log gi_f] + c,
    amb c fixat per la normalització conjunta (els % sumen 100 per construcció). κ comú, estimat amb el moviment
    relatiu (centrat per municipi-elecció) de l'entrenament."""
    name = 'F · Composicional (log-swing)'

    def fit(self, train):
        super().fit(train)
        t = train[(train.ran == True) & (train.ran_prev == True) & (train.y > .3) & (train.m_prev > .3) & (train.g > .3) & (train.gi > .3)]
        x = np.log(t.g) - np.log(t.gi); yv = np.log(t.y) - np.log(t.m_prev)
        k = [t.mun, t.mid]
        x = x - x.groupby(k).transform('mean'); yv = yv - yv.groupby(k).transform('mean')
        self.k = float((x * yv).sum() / (x * x).sum()) if (x * x).sum() > 0 else 0.0
        return self

    def pred_row(self, r):
        if _f(r.g) > .3 and _f(r.gi) > .3 and r.m_prev > 0:
            return r.m_prev * (r.g / r.gi) ** self.k
        return r.m_prev


class R_Reversio(Base):
    """R · Persistència amb reversió a la mitjana pròpia: ŷ = m_prev + ρ·(mitjana municipal històrica − m_prev)."""
    name = 'R · Reversió a la mitjana'

    def fit(self, train):
        super().fit(train)
        t = _fitted(train).sort_values('year')
        t['hmean'] = t.groupby(['mun', 'fam']).m_prev.transform(lambda s: s.expanding().mean())
        x = (t.hmean - t.m_prev).values; y = t.dy.values
        self.rho = float(np.clip((x * y).sum() / max((x * x).sum(), 1e-9), 0, 1))
        self.hist = train[train.y.notna()].groupby(['mun', 'fam']).y.mean().to_dict()
        return self

    def pred_row(self, r):
        return r.m_prev + self.rho * (self.hist.get((r.mun, r.fam), r.m_prev) - r.m_prev)


def battery():
    return [A_Persistencia, G_SimuladorActual, B_OLS, C_PanelFE, D_Ridge, E_Jerarquic, F_Composicional, R_Reversio,
            lambda: S_Swing('dg'), lambda: S_Swing('dgn'), lambda: S_Swing('dgi'), lambda: S_Swing('dan')]


class S2_Swing(Base):
    """S2 · Swing parcial amb dos senyals: Δy = β_f·dgn + γ_f·dan (generals i autonòmiques), amb encongiment
    de cada coeficient de família cap al coeficient comú (ridge cap a la mitjana pooled)."""
    name = 'S2 · Swing generals + autonòmiques'
    lam = 10.0

    def fit(self, train):
        super().fit(train)
        t = _fitted(train)
        X = t[['dgn', 'dan']].values.astype(float); y = t.dy.values
        self.w0 = np.linalg.lstsq(X, y, rcond=None)[0]
        self.w = {}
        P = self.lam * 100 * np.eye(2)
        for f, q in t.groupby('fam'):
            Xf = q[['dgn', 'dan']].values.astype(float)
            self.w[f] = np.linalg.solve(Xf.T @ Xf + P, Xf.T @ q.dy.values + P @ self.w0)
        return self

    def pred_row(self, r):
        return r.m_prev + float(np.array([r.dgn, r.dan]) @ self.w.get(r.fam, self.w0))


def battery_full():
    return battery() + [S2_Swing]


class F2_Composicional(Base):
    """F2 · Composicional amb dos senyals (logit multinomial uniforme):
        log ŷ_f = log m_prev_f + κ_g·log(g_f/gn_f) + κ_a·log(a_f/an_f) + c,   c per normalització.
    Invariant a la participació: un canvi comú de participació a les generals no altera els percentatges
    municipals (desapareix en normalitzar). κ comuns, estimats amb moviments relatius centrats."""
    name = 'F2 · Composicional generals + autonòmiques'
    sigs = (('g', 'gn'), ('a', 'an'))

    def __init__(self, sigs=None, name=None):
        if sigs:
            self.sigs = sigs
        if name:
            self.name = name

    def _x(self, d):
        cols = []
        for a, b in self.sigs:
            ok = (d[a] > .3) & (d[b] > .3)
            cols.append(np.where(ok, np.log(d[a].clip(lower=.3)) - np.log(d[b].clip(lower=.3)), 0.0))
        return np.c_[tuple(cols)]

    def fit(self, train):
        super().fit(train)
        t = train[(train.ran == True) & (train.ran_prev == True) & (train.y > .3) & (train.m_prev > .3)].copy()
        X = self._x(t); yv = (np.log(t.y) - np.log(t.m_prev)).values
        key = (t.mun + t.mid).values
        Xc = X - pd.DataFrame(X).groupby(key).transform('mean').values
        yc = yv - pd.Series(yv).groupby(key).transform('mean').values
        self.k = np.linalg.lstsq(Xc, yc, rcond=None)[0]
        return self

    def predict(self, test):
        t = _prep(test)
        X = self._x(t)
        out = []
        for i, (_, r) in enumerate(t.iterrows()):
            out.append(self.entry_pred(r) if not r.ran_prev else (r.m_prev * float(np.exp(X[i] @ self.k)) if r.m_prev > 0 else 0))
        return np.clip(np.array(out, float), 0, None)


def battery_full():
    return battery() + [S2_Swing, F2_Composicional,
                        lambda: F2_Composicional(sigs=(('g', 'gn'),), name='F1 · Composicional generals (gn)'),
                        lambda: F2_Composicional(sigs=(('a', 'an'),), name='F1 · Composicional autonòmiques (an)')]


class S3_Swing(S2_Swing):
    """S3 · S2 + desgast de l'alcaldia: Δy = β_f·dgn + γ_f·dan + δ·incumbent (δ comú, estimat amb l'entrenament)."""
    name = 'S3 · Swing generals + autonòmiques + desgast alcaldia'

    def fit(self, train):
        super().fit(train)
        t = _fitted(train)
        res = t.dy.values - np.array([np.array([a, b]) @ self.w.get(f, self.w0) for a, b, f in zip(t.dgn, t.dan, t.fam)])
        inc = t.inc_f.values
        self.delta = float(res[inc == 1].mean() - res[inc == 0].mean()) if inc.sum() >= 5 else 0.0
        self.off = float(res[inc == 0].mean()) if (inc == 0).sum() else 0.0
        return self

    def pred_row(self, r):
        return super().pred_row(r) + (self.delta if r.inc_f == 1 else 0.0)


def battery_full():  # noqa: F811 — llista definitiva de models avaluats a la matriu comparativa
    return battery() + [S2_Swing, S3_Swing, F2_Composicional,
                        lambda: F2_Composicional(sigs=(('g', 'gn'),), name='F1 · Composicional generals (gn)'),
                        lambda: F2_Composicional(sigs=(('a', 'an'),), name='F1 · Composicional autonòmiques (an)')]
