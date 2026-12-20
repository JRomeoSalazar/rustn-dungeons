// La Mina de Óxido: cada dato tiene su tipo.
fn main() {
    println!("==========================");
    println!("     LA MINA DE ÓXIDO");
    println!("==========================");
    println!("Tuerca enciende el farol y baja.");

    let icon: char = '@';
    let max_health: i32 = 20;
    let mut health: i32 = max_health;
    let mut gold: i32 = 0;
    let luck: f64 = 1.5;
    let has_key: bool = true;
    println!("{icon} Vida: {health}/{max_health}  Oro: {gold}");

    println!("Un goblin salta de una vagoneta y te araña.");
    health -= 3;
    println!("Al huir se le caen unas monedas.");
    let loot = 5.0 * luck;
    gold += loot as i32;
    println!("{icon} Vida: {health}/{max_health}  Oro: {gold}");
    println!("¿Llevas la llave? {has_key}");
}
