"""Harmonització de candidatures en espais polítics (famílies) · motor estadístic Think O'Clock.

Regles explícites, auditables i comunes a tots els municipis. Cada regla diu per què.
Principi: no construir equivalències artificials. Quan una llista barreja dos espais
(p. ex. Guanyem Badalona en Comú + ERC el 2019), la candidatura es marca com a MIXTA
i les famílies afectades queden com a dada absent per a aquella elecció.
"""
from __future__ import annotations
import re

FAMILIES = ['PSC', 'ERC', 'JUN', 'COM', 'PP', 'CS', 'VOX', 'CUP']
# OTH = altres supramunicipals; LOC = llistes estrictament locals (només municipals)

# Coalicions que barregen espais: (sigles exactes) -> famílies que deixen de ser comparables
MIXED = {
    'GBeC - ERC - Avancem - MES - AM': ('ERC', 'COM'),   # Badalona M2019: Guanyem Badalona en Comú + ERC
    'JxSí': ('ERC', 'JUN'),                              # Parlament 2015: CDC + ERC
    'PSC-CC-IC-V': ('PSC', 'COM'),                       # Parlament 1999 (Lleida, Girona, Tarragona): PSC + ICV
}

_RULES: list[tuple[str, str]] = [
    # PSC: totes les marques del PSC (PSC-PM, PSC-CP, PSC-CpC, PSC-UNITS-CP...). PSOE (Sector Històric) NO.
    (r'^PSC', 'PSC'),
    # Espai convergent: CiU (1980-2015), CDC/DL/PDC, JxCat/Junts i marques municipals de Junts.
    (r'^(CIU|CIU-.*|PDC|DL|CDC|JXCAT.*|JUNTSXCAT|CAT-JUNTS\+|JUNTS|JXV-JUNTS|CM)$', 'JUN'),
    # ERC i marques municipals d'ERC (Ara Mollet, Acció Granollers-ERC, Reus Esquerra Nacional...)
    (r'^(ERC|EPDD|ERFN|EC-FED|ESQUERRA-ACCENT|AG-ESQUERRA|ARA MOLLET|ERC-)', 'ERC'),
    # Espai ecosocialista: PSUC → IC → ICV(-EUiA) → En Comú Podem → Sumar / Comuns, Podem i confluències locals
    (r'^(PSUC|PSUC-ENE|PCC|PEC-PCC|IC|IC-.*|ICV.*|IU.*|EUIA|EU-IU|EN COMÚ|ECP.*|CATSÍQUEESPOT|CATCOMÚ-PODEM|'
     r'SUMAR.*|COMUNS SUMAR|PODEMOS|CEC-PODEMOS|MÁS PAÍS|VSP|GANEMOS|BADALONA EN COMÚ-PA|BCOMÚP-.*|GBEC-MCAT|'
     r'VEC-ECG|VECP-C|MECP-C|MEC-ECG|MEC - ECG|GEC-ECG|GECP-C|RECP-C|ECP -ECG|COMUDELLEIDA.*|COMÚDELLEIDA.*|COMÚ DE LLE|'
     r'EM-EPM|CM - E|MR-AO-E|ICV-EPM)$', 'COM'),
    (r'^(PP|AP-PDP-UL|A\.P\.|AP-CC|CD)$', 'PP'),
    (r"^(C'S|CS)$", 'CS'),
    (r'^VOX$', 'VOX'),
    # CUP i marques municipals de la CUP / Alternativa Municipalista
    (r'^(CUP.*|C\.U\.P\.|CRIDA-CUP|CRIDA - CUP - AMUNT|FEM-AMUNT|CG-CUP-AMUNT|CPG-CUP-PA|GXM-CUP-AMUNT|VERDS-CUP|'
     r'FRONT REPUB|A\.U\.P\.)$', 'CUP'),
]
_COMPILED = [(re.compile(p), f) for p, f in _RULES]
# Excepcions: semblen d'un espai però no ho són
_EXCLUDE = {'PSOE-H', 'PDECAT', 'PDECAT-E-CIU', 'UNIO.CAT', 'CUPS'}


def family(sigles: str, municipal: bool) -> str:
    s = sigles.strip().upper()
    if sigles in MIXED:
        return 'MIX'
    if s not in _EXCLUDE:
        for rx, f in _COMPILED:
            if rx.match(s):
                return f
    return 'LOC' if municipal else 'OTH'
