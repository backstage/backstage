import{T as P}from"./TablePagination-Bbj-yRvS.js";import"./iframe-DTfmXPpm.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-C4luBamB.js";import"./index-CyW16PuP.js";import"./Select-Cwn98bML.js";import"./BUIRoutingProvider-WwcXd4bA.js";import"./useFocusRing-BqxCzbta.js";import"./Button-DIU8pWep.js";import"./utils-ffgtD381.js";import"./Label-CF2RclEx.js";import"./Hidden-DV_HhHJ5.js";import"./useLabel-blSSjmpE.js";import"./useLabels-CLbCeLtg.js";import"./number-Daa5p_0D.js";import"./I18nProvider-Dpo33l_S.js";import"./useButton-Ci7XcQl-.js";import"./usePress-xQ_wp1hb.js";import"./textSelection-CJTxHTTn.js";import"./getMetaValue-D50k4V05.js";import"./useHover-CmNWdnhZ.js";import"./FieldError-BVwKaYTY.js";import"./Text-BfxkMrz6.js";import"./Form-OUPfwMlQ.js";import"./useFormValidation-CCZF8gOD.js";import"./ListBox-Cur4m_eL.js";import"./useCollection-Ct2mWh4s.js";import"./keyboard-Cq6o3mmx.js";import"./FocusScope-X72M6_qb.js";import"./useEvent-DmscAqdU.js";import"./useControlledState-CiVZQlR1.js";import"./useLoadMoreSentinel-DTrwFVZQ.js";import"./Autocomplete-K7aJgTEL.js";import"./useLocalizedStringFormatter-BjxeraMD.js";import"./SelectionIndicator-Cm7NG_wO.js";import"./useListState-DeyZrwIj.js";import"./Dialog-CQ37ndXz.js";import"./Heading-DLSsCmoL.js";import"./useOverlayTriggerState-D9XJyLBk.js";import"./VisuallyHidden-DQcd3o2Z.js";import"./animation-DVsKMEMG.js";import"./useField-Bb0u3_la.js";import"./useFormReset-CJA97n-2.js";import"./Input-DSrUDDaH.js";import"./SearchField-ng_Qd47k.js";import"./useTextField-viY6r-i2.js";import"./useFilter-Dxyi5dT9.js";import"./useCollectionAdapter-3u7WWLYV.js";import"./Avatar-CZyLunFR.js";import"./Skeleton-BHntY9wH.js";import"./FieldLabel-Bq9TOW8N.js";import"./FieldError-CU_94JzL.js";import"./Popover-8EoY-_5y.js";import"./Text-cy8SmlRf.js";import"./ButtonIcon-CIMyA1sd.js";const p=()=>{},de={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},a={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},r={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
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
