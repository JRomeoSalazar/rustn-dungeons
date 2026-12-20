// La Mina de Óxido: la vida y el oro cambian.
fn main() {
    println!("==========================");
    println!("     LA MINA DE ÓXIDO");
    println!("==========================");
    println!("Tuerca enciende el farol y baja.");

    let max_health = 20;
    let mut health = max_health;
    let mut gold = 0;
    println!("Vida: {health}/{max_health}  Oro: {gold}");

    println!("Un goblin salta de una vagoneta y te araña.");
    health -= 3;
    println!("Al huir se le caen unas monedas.");
    gold += 5;
    println!("Vida: {health}/{max_health}  Oro: {gold}");
}
