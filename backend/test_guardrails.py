
from types import SimpleNamespace
from app.guardrails.dietary import validate_dish_for_user

dishes = [
    SimpleNamespace(
        name="Paneer",
        veg_type="veg",
        jain_friendly=True,
        allergens=[]
    ),
    SimpleNamespace(
        name="Egg Rice",
        veg_type="egg",
        jain_friendly=False,
        allergens=[]
    ),
    SimpleNamespace(
        name="Chicken Biryani",
        veg_type="nonveg",
        jain_friendly=False,
        allergens=[]
    )
]

for diet in ["veg", "jain", "eggetarian", "nonveg"]:
    user = SimpleNamespace(diet=diet, allergens=[])

    print(f"\nDiet: {diet}")

    for dish in dishes:
        result = validate_dish_for_user(user, dish)
        print(dish.name, "->", result["allowed"])
