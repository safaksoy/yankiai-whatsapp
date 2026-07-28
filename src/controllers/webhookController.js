async function webhookController(req, res) {

    console.log("📩 Webhook controller çalıştı.");

    return res.sendStatus(200);

}

module.exports = webhookController;