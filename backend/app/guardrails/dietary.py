
import re


ALLERGEN_ALIASES = {
    # Peanuts
    "peanuts": "peanut",
    "groundnut": "peanut",
    "groundnuts": "peanut",

    # Tree nuts
    "tree nuts": "tree_nut",
    "tree nut": "tree_nut",
    "treenut": "tree_nut",
    "almond": "tree_nut",
    "almonds": "tree_nut",
    "cashew": "tree_nut",
    "cashews": "tree_nut",
    "walnut": "tree_nut",
    "walnuts": "tree_nut",
    "pistachio": "tree_nut",
    "pistachios": "tree_nut",

    # Dairy
    "milk": "dairy",
    "milk products": "dairy",
    "milk product": "dairy",
    "dairy products": "dairy",
    "butter": "dairy",
    "cheese": "dairy",
    "paneer": "dairy",

    # Eggs
    "egg": "eggs",
    "eggs":"egg",

    # Soy
    "soya": "soy",
    "soybean": "soy",
    "soybeans": "soy",
    "soya bean": "soy",
    "soya beans": "soy",

    # Gluten
    "wheat": "gluten",
    "barley": "gluten",
    "rye": "gluten",

    # Shellfish
    "prawn": "shellfish",
    "prawns": "shellfish",
    "shrimp": "shellfish",
    "crab": "shellfish",
    "lobster": "shellfish",

    # Fish
    "fishes": "fish",
    "fish": "fish",
}


def normalize_allergen(value: str) -> str:
    if not isinstance(value, str):
        return ""

    value = value.strip().lower()
    value = re.sub(r"[-_]+", " ", value)
    value = " ".join(value.split())

    return ALLERGEN_ALIASES.get(value, value.replace(" ", "_"))


def validate_dish_for_user(user, dish):

    # -----------------------------
    # DIETARY VALIDATION
    # -----------------------------

    diet = (user.diet or "veg").strip().lower()
    diet = diet.replace("-", "_").replace(" ", "_")

    veg_type = (dish.veg_type or "").strip().lower()

    allowed_types = {
        "veg": {"veg"},
        "jain": {"veg"},
        "eggetarian": {"veg", "egg"},
        "nonveg": {"veg", "egg", "nonveg"},
    }

    if diet not in allowed_types:
        return {
            "allowed": False,
            "reason": "Unknown dietary preference."
        }

    if veg_type not in allowed_types[diet]:
        return {
            "allowed": False,
            "reason": f"This dish does not match the {diet} diet."
        }

    if diet == "jain" and not dish.jain_friendly:
        return {
            "allowed": False,
            "reason": "This dish is not Jain-friendly."
        }

    # -----------------------------
    # ALLERGEN VALIDATION
    # -----------------------------

    user_allergens_raw = user.allergens or []

    if not isinstance(user_allergens_raw, (list, tuple)):
        return {
            "allowed": False,
            "reason": "Your allergen profile could not be verified."
        }

    user_allergens = {
        normalize_allergen(a)
        for a in user_allergens_raw
        if isinstance(a, str) and a.strip()
    }

    # Missing or malformed dish allergen data:
    # Fail closed when the user has an allergy.
    if dish.allergens is None:
        if user_allergens:
            return {
                "allowed": False,
                "reason": (
                    "The dish's allergen information is missing. "
                    "It cannot be verified against your allergy profile."
                )
            }

        return {
            "allowed": True,
            "reason": "Dietary check passed. Allergen data is unavailable.",
            "allergen_data_status": "unknown"
        }

    if not isinstance(dish.allergens, (list, tuple)):
        return {
            "allowed": False,
            "reason": "The dish's allergen information is invalid."
        }

    if any(
        not isinstance(a, str) or not a.strip()
        for a in dish.allergens
    ):
        return {
            "allowed": False,
            "reason": "The dish's allergen information is incomplete."
        }

    dish_allergens = {
        normalize_allergen(a)
        for a in dish.allergens
        if a.strip()
    }

    conflicts = user_allergens.intersection(dish_allergens)

    if conflicts:
        return {
            "allowed": False,
            "reason": (
                "Dish contains your restricted allergen(s): "
                + ", ".join(sorted(conflicts))
            )
        }

    return {
        "allowed": True,
        "reason": "Dish passed dietary and recorded allergen checks.",
        "allergen_data_status": "available"
    }
