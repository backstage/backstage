import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-qNBXTBGT.js";import{T as y}from"./TestRouter-C0ZVr6Pv.js";import{P as l}from"./PluginHeader-DYtFBS1m.js";import{C as p}from"./Container-Dvfc6Lan.js";import{T as t}from"./Text-Br_YS_cw.js";import{B as j}from"./BUIProvider-B5eYhaW5.js";import"./preload-helper-PPVm8Dsz.js";import"./index-C7xKpQf5.js";import"./index-DE4PBhqx.js";import"./utils-AVybiMw9.js";import"./useObjectRef-BNmeZnT9.js";import"./useCollection-oDhTKMDw.js";import"./CollectionBuilder-DwH_6c5m.js";import"./filterDOMProps-BShFhimH.js";import"./openLink-BtHwOCBM.js";import"./Hidden-BKAu-Ii0.js";import"./keyboard-CqglXOwO.js";import"./getMetaValue-B-KgIa3m.js";import"./FocusScope-CMGxxgPy.js";import"./useEvent-DzIqikJR.js";import"./useFocusRing-ltuK6PlH.js";import"./I18nProvider-dL-lQI6s.js";import"./usePress-CyxBreKO.js";import"./textSelection-B_K-A-YS.js";import"./useControlledState-BQBnTp-X.js";import"./Link-DaCzrPXi.js";import"./useLink-BbrdbO64.js";import"./useHover-BBsnYm7C.js";import"./useLocalizedStringFormatter-tQEn5Wpb.js";import"./Button-Dn-W9036.js";import"./Label-hx9_i2tY.js";import"./useLabel-DOqNDUlS.js";import"./useLabels-BcSFV1vO.js";import"./number-BFMhNfIB.js";import"./useButton-CErPt5ME.js";import"./Menu-D9wBkRZf.js";import"./Autocomplete-BGv4kW_O.js";import"./useLoadMoreSentinel-D40D56O0.js";import"./Input-C9o6muHS.js";import"./ListBox-D89oBAAP.js";import"./SelectionIndicator-DeQiTIth.js";import"./Separator-D7KW9mci.js";import"./Text-BFfpmGLN.js";import"./useListState-Bc-NuH2I.js";import"./Dialog-CckvMokq.js";import"./Heading-BCxvr955.js";import"./useOverlayTriggerState-DqmLOslw.js";import"./VisuallyHidden-ClseF82S.js";import"./animation-CJRsKKl0.js";import"./SearchField-CiCE6sRj.js";import"./FieldError-BdhJ7-Iz.js";import"./Form-hlfeQKe8.js";import"./useFormValidation-DNu7DYar.js";import"./useTextField-Dn18VGu6.js";import"./useField-CU9kimLy.js";import"./useFormReset-DioD36uQ.js";import"./Virtualizer-591VQwfa.js";import"./useFilter-XY_OZQV3.js";import"./getNodeText-DEXLBIU-.js";import"./BUIRoutingProvider-tjHFZhsL.js";import"./Link-HLkZOyq1.js";import"./Tooltip-DHeHmIDx.js";import"./useTooltipTriggerState-CZTGA4uE.js";import"./VisuallyHidden-DpJB8t0d.js";import"./Tabs-CsKVC7On.js";import"./useHasTabbableChild-CDhjnvUf.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
