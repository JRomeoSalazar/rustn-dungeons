// La Mina de Óxido: las reglas del juego viven en funciones.
fn main() {
    print_title();

    let max_health: i32 = 20;
    let mut health: i32 = max_health;
    let mut gold: i32 = 0;
    let luck: f64 = 1.5;
    let has_key: bool = true;
    print_status(health, max_health, gold);

    println!("Un goblin salta de una vagoneta y te araña.");
    health -= compute_damage(5, 2);
    println!("Al huir se le caen unas monedas.");
    let loot = 5.0 * luck;
    gold += loot as i32;
    print_status(health, max_health, gold);
    println!("¿Llevas la llave? {has_key}");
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

fn compute_damage(attack: i32, defense: i32) -> i32 {
    attack - defense
}
