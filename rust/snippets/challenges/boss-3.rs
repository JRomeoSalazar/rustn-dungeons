fn main() {
    let hammer = String::from("martillo");
    /*<tribute*/confiscate(hammer.clone());/*>*/

    let mut boss_health = 9;
    while /*<condition*/boss_health > 0/*>*/ {
        /*<strike*/boss_health = strike(boss_health);/*>*/
    }
    println!("Vida del Recaudador: {boss_health}");
    println!("Conservas tu {hammer}.");
}

fn confiscate(item: String) {
    println!("El Recaudador se guarda: {item}");
}

fn strike(health: i32) -> i32 {
    health - 3
}
