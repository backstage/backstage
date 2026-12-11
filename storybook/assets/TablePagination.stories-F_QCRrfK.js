import{T as P}from"./TablePagination-97T3vy5o.js";import"./iframe-D_DdQ-Pr.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-CNuQfHH9.js";import"./index-D9SZbuyE.js";import"./Select-BCgaFRbQ.js";import"./BUIRoutingProvider-Bv3h8emw.js";import"./useFocusRing-BihVy0GW.js";import"./Button-UbIkb40J.js";import"./utils-BMKRX00a.js";import"./Label-KB4_Joi_.js";import"./Hidden-BHujS8Kb.js";import"./useLabel-CVrJsnoU.js";import"./useLabels-CKbGNRe4.js";import"./number-Dxdf4kZ8.js";import"./I18nProvider-BHUdWG_M.js";import"./useButton-DfYloWzG.js";import"./usePress-AR6hBwjL.js";import"./textSelection-BlZwlp1w.js";import"./getMetaValue-CEUpHiok.js";import"./useHover-mF-a0KQE.js";import"./FieldError-6pOfN1Y4.js";import"./Text-SVa9oDG4.js";import"./Form-BCQl58BK.js";import"./useFormValidation-DAil5Fdg.js";import"./ListBox-C4iIArj7.js";import"./useCollection-CY6tl0Yy.js";import"./keyboard-D6xu7Ado.js";import"./FocusScope-g829joDk.js";import"./useEvent-BUkaHlxb.js";import"./useControlledState-DOQYsutZ.js";import"./useLoadMoreSentinel-BHTPrcZb.js";import"./Autocomplete-Sw6ZMGIg.js";import"./useLocalizedStringFormatter-Cs6kbPNV.js";import"./SelectionIndicator-S12sX8yu.js";import"./useListState-CSBI_xaJ.js";import"./Dialog-DWWgH15u.js";import"./Heading-BNMDemTD.js";import"./useOverlayTriggerState-B6Fu3u8D.js";import"./VisuallyHidden-Kp9HSfUG.js";import"./animation-DxQDsEW-.js";import"./useField-CezTF2-I.js";import"./useFormReset-Cqzv0uXX.js";import"./Input-BcNLM6Rd.js";import"./SearchField-B9-qF0ya.js";import"./useTextField-D5P1KR8x.js";import"./useFilter-BZ_L-2sw.js";import"./useCollectionAdapter-qbglQpG2.js";import"./Avatar-CMKTHZ1c.js";import"./Skeleton-DTxZmF_N.js";import"./FieldLabel--OElgpgt.js";import"./FieldError-LaZzVJg8.js";import"./Popover-B3WIXEgW.js";import"./Text-B3GjbIgg.js";import"./ButtonIcon-pPxG3cxI.js";const p=()=>{},de={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},a={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},r={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
}`,...o.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 90,
    hasNextPage: false,
    hasPreviousPage: true
  }
}`,...a.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 40,
    hasPreviousPage: true
  }
}`,...r.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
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
}`,...i.parameters?.docs?.source}}};const he=["Default","FirstPage","LastPage","MiddlePage","WithoutPageSizeOptions","CursorPagination","CustomLabel","EmptyState"];export{s as CursorPagination,n as CustomLabel,e as Default,i as EmptyState,o as FirstPage,a as LastPage,r as MiddlePage,t as WithoutPageSizeOptions,he as __namedExportsOrder,de as default};
