
ALLERGEN_ALIASES = {
    "peanuts": "peanut",
    "tree nuts": "tree_nut",
    "treenut": "tree_nut",
}


def normalize_allergen(value: str) -> str:
    value = value.strip().lower().replace("-", "_")
    return ALLERGEN_ALIASES.get(value, value)


def validate_dish_for_user(user, dish):
   

    diet = (user.diet or "veg").strip().lower()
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

    user_allergens = {
        normalize_allergen(a)
        for a in (user.allergens or [])
    }

    dish_allergens = {
        normalize_allergen(a)
        for a in (dish.allergens or [])
    }

    conflicts = user_allergens.intersection(dish_allergens)

    if conflicts:
        return {
            "allowed": False,
            "reason": "Dish contains your restricted allergen(s): "
                      + ", ".join(sorted(conflicts))
        }

    return {
        "allowed": True,
        "reason": "Dish passed dietary and allergen checks."
    }
