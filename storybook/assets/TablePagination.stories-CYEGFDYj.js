import{T as P}from"./TablePagination-Dd0o_VKM.js";import"./iframe-CzZVRZU0.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-89ppGZMi.js";import"./index-YyiY8xHO.js";import"./Select-B7jxnUjJ.js";import"./BUIRoutingProvider-oc5cuWqF.js";import"./openLink-DRaBfkjW.js";import"./Button-BR51T3hZ.js";import"./utils-DZzIAWh6.js";import"./Label-BK92ZW1H.js";import"./Hidden-CfnUyM6O.js";import"./filterDOMProps-B6383Y8d.js";import"./useLabel-BfCeF3Og.js";import"./useLabels-CPcf_iMk.js";import"./number-oT2UwiDS.js";import"./I18nProvider-B_1hUxlj.js";import"./useButton-BxptkFSH.js";import"./usePress-DW0hSUIG.js";import"./textSelection-COJG_F_x.js";import"./getMetaValue-BkI76IN5.js";import"./useFocusRing-B2jgP_4t.js";import"./useHover-Cyo48DyX.js";import"./FieldError-BMa8oAnD.js";import"./Text-DpKbUHzE.js";import"./Form-0kPJ4PGr.js";import"./useFormValidation-FH_BCTO6.js";import"./ListBox-8Dfe_Iho.js";import"./useCollection-DKlDHvRJ.js";import"./CollectionBuilder-Cdg4Dyyc.js";import"./keyboard-Cwxaexf1.js";import"./FocusScope-CHrmJP_i.js";import"./useEvent-CPuBRcFg.js";import"./useControlledState-C9eLga7j.js";import"./useLoadMoreSentinel-Dh7Aq3sS.js";import"./Autocomplete-BpuYjQDT.js";import"./useLocalizedStringFormatter-CWCoYjmq.js";import"./SelectionIndicator-DMk84shN.js";import"./Separator-Dd1hHbDj.js";import"./useListState-CEJjy1ii.js";import"./Dialog-DYk80U4C.js";import"./Heading-DA0g6syl.js";import"./useOverlayTriggerState-DqQt096m.js";import"./VisuallyHidden-c3O7gVa7.js";import"./animation-Cm0ykHih.js";import"./useField-CTTB1jZe.js";import"./useFormReset-C10R9QET.js";import"./Input-BPVCoMtl.js";import"./SearchField-D7-K6yFp.js";import"./useTextField-C_Yi-0WY.js";import"./useFilter-HfcRa_vw.js";import"./useCollectionAdapter-DjUBD9N5.js";import"./Avatar-Burz-E4u.js";import"./Skeleton-BpJUdKFF.js";import"./FieldLabel-CJkkFyhy.js";import"./FieldError-B4HY2b4Y.js";import"./Popover-CAKtgi8I.js";import"./Text-DMvIJ8Kz.js";import"./ButtonIcon-DalWThLR.js";const p=()=>{},Ce={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},r={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},a={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    offset: 0,
    pageSize: 10,
    totalCount: 100,
    hasNextPage: true,
    hasPreviousPage: false,
    onNextPage: noop,
    onPreviousPage: noop,
    onPageSizeChange: noop,
    showPageSizeOptions: true
  }
}`,...e.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args
  }
}`,...o.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 90,
    hasNextPage: false,
    hasPreviousPage: true
  }
}`,...r.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 40,
    hasPreviousPage: true
  }
}`,...a.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    showPageSizeOptions: false
  }
}`,...t.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: undefined
  }
}`,...s.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 20,
    hasPreviousPage: true,
    getLabel: ({
      offset,
      pageSize,
      totalCount
    }) => {
      const page = Math.floor((offset ?? 0) / pageSize) + 1;
      const totalPages = Math.ceil((totalCount ?? 0) / pageSize);
      return \`Page \${page} of \${totalPages}\`;
    }
  }
}`,...n.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    totalCount: 0,
    hasNextPage: false
  }
}`,...i.parameters?.docs?.source}}};const ve=["Default","FirstPage","LastPage","MiddlePage","WithoutPageSizeOptions","CursorPagination","CustomLabel","EmptyState"];export{s as CursorPagination,n as CustomLabel,e as Default,i as EmptyState,o as FirstPage,r as LastPage,a as MiddlePage,t as WithoutPageSizeOptions,ve as __namedExportsOrder,Ce as default};
