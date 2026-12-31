export enum MachineState {
    Dealing = 'Dealing',
    // A character's owner decides whether to use their power.
    UsingPowers = 'UsingPowers',
    Burying = 'Burying',
    // The Seer sees what the others have buried.
    LookingAtBuriedCards = 'LookingAtBuriedCards',
    // The Tea Party picks up the cards given to her.
    ReceivingCards = 'ReceivingCards',
    // The first card is led for its player.
    LeadingFirstCard = 'LeadingFirstCard',
    Playing = 'Playing',
    EndingHand = 'EndingHand',
    EndOfGame = 'EndOfGame'
}
