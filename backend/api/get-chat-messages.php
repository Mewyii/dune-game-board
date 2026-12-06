<?php
declare(strict_types=1);

require_once __DIR__ . '/lib/bootstrap.php';

/*
 * GET ?sessionCode=ABC234&afterMessageId=12
 * 200 { messages: [{ id, playerId, playerName, text, sentAtMs }] } - messages sent after the given id, oldest first.
 */
handleRequest('GET', function (array $config): void {
    $sessionCode = readSessionCode($_GET['sessionCode'] ?? null);
    $afterMessageId = readRevision($_GET['afterMessageId'] ?? '0');

    $repository = SessionRepository::connect($config['database']);
    $repository->getSessionOrFail($sessionCode);

    sendJson(200, ['messages' => $repository->getChatMessagesAfter($sessionCode, $afterMessageId)]);
});
