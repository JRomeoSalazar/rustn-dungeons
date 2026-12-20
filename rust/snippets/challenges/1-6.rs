fn main() {
    let mut torches = 3;
    for room in 1..4 {
        if room == 3 {
            break;
        }
        torches -= 1;
        println!("Sala {room}: {torches} antorchas");
    }
    println!("Quedan {torches}");
}
