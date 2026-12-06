<?php
declare(strict_types=1);

require_once __DIR__ . '/lib/bootstrap.php';

/*
 * POST { sessionCode, deviceId, message }
 * 200  { message: { id, playerId, playerName, text, sentAtMs } }
 * 403  { error: 'not-seated' } - only devices with a seat can write messages.
 */
handleRequest('POST', function (array $config): void {
    $body = readJsonRequestBody();
    $sessionCode = readSessionCode($body->sessionCode ?? null);
    $deviceId = readDeviceId($body->deviceId ?? null);
    $messageText = readChatMessageText($body->message ?? null);

    $repository = SessionRepository::connect($config['database']);
    $repository->getSessionOrFail($sessionCode);

    $seat = $repository->findSeatOfDevice($sessionCode, $deviceId);
    if ($seat === null) {
        throw new HttpError(403, 'not-seated');
    }

    $sentAtMs = (int) floor(microtime(true) * 1000);
    $messageId = $repository->insertChatMessage(
        $sessionCode,
        $seat['playerId'],
        $seat['playerName'],
        $messageText,
        $sentAtMs,
    );

    sendJson(200, [
        'message' => [
            'id' => $messageId,
            'playerId' => $seat['playerId'],
            'playerName' => $seat['playerName'],
            'text' => $messageText,
            'sentAtMs' => $sentAtMs,
        ],
    ]);
});
