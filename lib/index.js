const { collections } = require('@wmfs/cardscript-schema')
const dottie = require('dottie')

module.exports = function (cardscript) {
  const lists = {
    $simpleTitleMaps: {}
  }

  function buildLabelList (id, choices) {
    if (!Array.isArray(choices)) {
      return
    }

    if (!lists.$simpleTitleMaps[id]) {
      lists.$simpleTitleMaps[id] = {}
    }

    if (!lists[id]) {
      lists[id] = []
    }

    for (const { title, value, showWhen, tooltip, color, subtitle, divider } of choices) {
      lists.$simpleTitleMaps[id][value] = title || value

      const choice = {
        text: title || value,
        label: title || value,
        value
      }

      if (showWhen) {
        choice.disable = showWhen
      }

      if (tooltip) {
        choice.tooltip = tooltip
      }

      if (color) {
        choice.color = color
      }

      if (subtitle) {
        choice.subtitle = subtitle
      }

      if (divider) {
        choice.divider = divider
      }

      const exists = lists[id].find(c => c.value === value)

      if (!exists) {
        lists[id].push(choice)
      }
    }
  }

  // cardscript-to-quasar adds the "None of these" option itself, so it's not in the list,
  // only in the titles used to show the answer. Same defaults as there.
  function addNoneTitle ({ id, isMultiSelect, noneOption }) {
    if (!isMultiSelect || !noneOption) return
    const { title = 'None of these', value = 'NONE' } = noneOption
    if (!lists.$simpleTitleMaps[id]) lists.$simpleTitleMaps[id] = {}
    lists.$simpleTitleMaps[id][value] = title
  }

  function buildTitleMap (title, choices) {
    if (!Array.isArray(choices)) {
      return
    }

    if (!lists.$simpleTitleMaps[title]) {
      lists.$simpleTitleMaps[title] = {}
    }

    for (const choice of choices) {
      lists.$simpleTitleMaps[title][choice.value] = choice.title || choice.value
    }
  }

  function parseElement (element) {
    const { type } = element

    const collection = collections[type]

    if (type === 'Input.ChoiceSet') {
      if (element.choices) {
        buildLabelList(element.id, element.choices)
      }

      if (element.filter) {
        const origId = `${element.id}Orig`
        const filteredId = `${element.id}Filt`

        buildLabelList(origId, element.choices)
        buildLabelList(filteredId, element.choices)
      }

      addNoneTitle(element)
    } else if (type === 'FactSet') {
      if (Array.isArray(element.facts)) {
        for (const fact of element.facts) {
          if (fact.choices) {
            buildTitleMap(fact.title, fact.choices, true)
          }
        }
      }
    } else if (type === 'Table' || type === 'MarkupTable') {
      if (Array.isArray(element.columns)) {
        for (const column of element.columns) {
          if (column.choices) {
            buildTitleMap(column.title || element.title, column.choices, true)
          }
        }
      }
    } else if (collection) {
      dottie.get(element, collection).forEach(parseElement)
    }
  }

  if (cardscript && cardscript.body) {
    cardscript.body.forEach(parseElement)
  }

  return lists
}
