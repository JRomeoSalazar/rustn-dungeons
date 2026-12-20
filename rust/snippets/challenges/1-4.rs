fn main() {
    let damage = compute_damage(6, 2);
    println!("Quitas {damage} de vida");
}

fn compute_damage(/*<params*/attack: i32, defense: i32/*>*/) -> i32 {
    /*<body*/attack - defense/*>*/
}
