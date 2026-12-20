// La Mina de Óxido: la forja toma el arma y la devuelve.
fn main() {
    print_title();

    let name = String::from("Tuerca");
    let mut bag = String::from("farol");
    println!("{name} baja con esto en la bolsa: {bag}.");

    let chest = String::from("llave inglesa");
    println!("En un cofre hay algo: {chest}.");
    let weapon = forge(chest);
    println!("{name} empuña su arma: {weapon}.");
    let mut journal = weapon.clone();
    journal.push_str(" en mano");

    let max_health: i32 = 20;
    let mut health: i32 = max_health; // copia: max_health no cambia
    let mut gold: i32 = 0;
    let luck: f64 = 1.5;
    print_status(health, max_health, gold);

    for room in 1..=3 {
        println!("--- Sala {room} ---");
        health = fight(health, room);
        if health <= 0 {
            break;
        }
        let loot = 5.0 * luck;
        gold += loot as i32;
        let find = format!("chatarra {room}");
        println!("Encuentras: {find}.");
        bag = format!("{bag}, {find}");
        journal = format!("{journal}, sala {room} superada");
        print_status(health, max_health, gold);
    }

    println!("Bolsa de {name}: {bag}. Arma: {weapon}.");
    println!("Diario: {journal}.");
    if health > 0 {
        println!("Al fondo se abre una puerta enorme.");
    } else {
        println!("El farol se apaga. Fin de la partida.");
    }
}

fn print_title() {
    println!("==========================");
    println!("     LA MINA DE ÓXIDO");
    println!("==========================");
}

fn print_status(health: i32, max_health: i32, gold: i32) {
    println!("@ Vida: {health}/{max_health}  Oro: {gold}");
}

// Se queda con el arma y entrega otra mejor.
fn forge(weapon: String) -> String {
    println!("La forja se traga tu {weapon} y ruge.");
    format!("{weapon} al rojo")
}

fn compute_damage(attack: i32, defense: i32, is_critical: bool) -> i32 {
    let damage = if attack > defense {
        attack - defense
    } else {
        1
    };
    if is_critical { damage * 2 } else { damage }
}

// Devuelve la vida que le queda a la heroína.
fn fight(health: i32, room: i32) -> i32 {
    let mut hero_health = health;
    let mut goblin_health = 4 + room * 2;
    let mut turn = 1;
    while goblin_health > 0 && hero_health > 0 {
        let damage = compute_damage(5, 2, turn == 2);
        goblin_health -= damage;
        println!("Turno {turn}: golpeas y quitas {damage}.");
        if goblin_health > 0 {
            hero_health -= compute_damage(room + 2, 2, false);
            println!("El goblin responde. Te quedan {hero_health}.");
        }
        turn += 1;
    }
    hero_health
}
