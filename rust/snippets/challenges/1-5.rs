fn main() {
    let gold = 3;
    let has_hammer = false;

    if /*<condition*/gold > 0/*>*/ {
        println!("Las monedas tintinean.");
    }

    let damage = if has_hammer { 4 } else { /*<other*/1/*>*/ };
    println!("Golpeas y quitas {damage}.");
}
