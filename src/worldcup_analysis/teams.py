CANONICAL_TEAM_NAMES = {
    "Algeria": "Algeria",
    "Argentina": "Argentina",
    "Australia": "Australia",
    "Austria": "Austria",
    "Belgium": "Belgium",
    "Bosnia & Herzegovina": "Bosnia and Herzegovina",
    "Bosnia and Herzegovina": "Bosnia and Herzegovina",
    "Brazil": "Brazil",
    "Cabo Verde": "Cabo Verde",
    "Canada": "Canada",
    "Cape Verde": "Cabo Verde",
    "Colombia": "Colombia",
    "Congo DR": "Congo DR",
    "Cote d'Ivoire": "Cote d'Ivoire",
    "Curacao": "Curacao",
    "Curaçao": "Curacao",
    "Czech Republic": "Czechia",
    "Czechia": "Czechia",
    "DR Congo": "Congo DR",
    "Ecuador": "Ecuador",
    "Egypt": "Egypt",
    "England": "England",
    "France": "France",
    "Germany": "Germany",
    "Ghana": "Ghana",
    "Haiti": "Haiti",
    "IR Iran": "IR Iran",
    "Iran": "IR Iran",
    "Iraq": "Iraq",
    "Ivory Coast": "Cote d'Ivoire",
    "Japan": "Japan",
    "Jordan": "Jordan",
    "Korea Republic": "Korea Republic",
    "Mexico": "Mexico",
    "Morocco": "Morocco",
    "Netherlands": "Netherlands",
    "New Zealand": "New Zealand",
    "Norway": "Norway",
    "Panama": "Panama",
    "Paraguay": "Paraguay",
    "Portugal": "Portugal",
    "Qatar": "Qatar",
    "Saudi Arabia": "Saudi Arabia",
    "Scotland": "Scotland",
    "Senegal": "Senegal",
    "South Africa": "South Africa",
    "South Korea": "Korea Republic",
    "Spain": "Spain",
    "Sweden": "Sweden",
    "Switzerland": "Switzerland",
    "Tunisia": "Tunisia",
    "Turkey": "Turkiye",
    "Turkiye": "Turkiye",
    "Türkiye": "Turkiye",
    "United States": "United States",
    "Uruguay": "Uruguay",
    "USA": "United States",
    "Uzbekistan": "Uzbekistan",
}


PLACEHOLDER_PREFIXES = ("1", "2", "3", "W", "L")


def canonicalize_team_name(name: str) -> str:
    stripped = name.strip()
    if not stripped:
        return stripped
    if stripped[0] in PLACEHOLDER_PREFIXES and len(stripped) <= 7:
        return stripped
    return CANONICAL_TEAM_NAMES.get(stripped, stripped)
