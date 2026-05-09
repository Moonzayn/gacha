<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

$dbFile = __DIR__ . '/gacha_data.json';

// Default data
$defaultData = [
    'limit' => 10,
    'claims' => [],
    'chances' => [
        'tryagain' => 60,
        'celestial' => 25,
        'divine' => 14.9,
        'infinity' => 0.1
    ],
    'pin' => '0000'
];

// Read data
function readData() {
    global $dbFile, $defaultData;
    if (!file_exists($dbFile)) {
        file_put_contents($dbFile, json_encode($defaultData));
        return $defaultData;
    }
    $content = file_get_contents($dbFile);
    $data = json_decode($content, true);
    return $data ?: $defaultData;
}

// Write data
function writeData($data) {
    global $dbFile;
    file_put_contents($dbFile, json_encode($data, JSON_PRETTY_PRINT));
}

$data = readData();

$method = $_SERVER['REQUEST_METHOD'];

// GET request - return all data
if ($method === 'GET') {
    echo json_encode($data);
    exit;
}

// POST request - handle actions
if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);

    if (!$input || !isset($input['action'])) {
        echo json_encode(['error' => 'No action specified', 'received' => $input]);
        exit;
    }

    $action = $input['action'];

    switch ($action) {
        case 'reset':
            $data['limit'] = intval($input['limit'] ?? 10);
            $data['claims'] = [];
            writeData($data);
            echo json_encode(['success' => true, 'data' => $data]);
            break;

        case 'addClaim':
            $claim = [
                'refId' => $input['refId'] ?? '',
                'rarity' => $input['rarity'] ?? '',
                'username' => $input['username'] ?? 'Anonymous',
                'ts' => $input['ts'] ?? (time() * 1000)
            ];
            // Add to beginning
            array_unshift($data['claims'], $claim);
            // Keep only last 100 claims
            if (count($data['claims']) > 100) {
                $data['claims'] = array_slice($data['claims'], 0, 100);
            }
            writeData($data);
            echo json_encode(['success' => true, 'data' => $data]);
            break;

        case 'updateChances':
            $data['chances'] = $input['chances'] ?? $data['chances'];
            writeData($data);
            echo json_encode(['success' => true, 'data' => $data]);
            break;

        case 'updatePin':
            $data['pin'] = $input['pin'] ?? '0000';
            writeData($data);
            echo json_encode(['success' => true]);
            break;

        default:
            echo json_encode(['error' => 'Unknown action: ' . $action]);
            break;
    }
    exit;
}

// Method not allowed
echo json_encode(['error' => 'Method not allowed']);
