// La Mina de Óxido: el juego toma decisiones.
fn main() {
    print_title();

    let max_health: i32 = 20;
    let mut health: i32 = max_health;
    let mut gold: i32 = 0;
    let luck: f64 = 1.5;
    let has_key: bool = true;
    print_status(health, max_health, gold);

    println!("Un goblin salta de una vagoneta y te araña.");
    health -= compute_damage(5, 2, false);
    println!("Al huir se le caen unas monedas.");
    let loot = 5.0 * luck;
    gold += loot as i32;
    print_status(health, max_health, gold);

    if has_key {
        println!("La llave gira. La puerta de la mina se abre.");
    } else {
        println!("La puerta no cede. Toca volver otro día.");
    }
}

fn print_title() {
    println!("==========================");
    println!("     LA MINA DE ÓXIDO");
    println!("==========================");
    println!("Tuerca enciende el farol y baja.");
}

fn print_status(health: i32, max_health: i32, gold: i32) {
    println!("@ Vida: {health}/{max_health}  Oro: {gold}");
}

fn compute_damage(attack: i32, defense: i32, is_critical: bool) -> i32 {
    let damage = if attack > defense {
        attack - defense
    } else {
        1
    };
    if is_critical { damage * 2 } else { damage }
}
