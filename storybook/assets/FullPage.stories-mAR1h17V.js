import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-CpWFrTv6.js";import{T as y}from"./TestRouter-C58fs8U6.js";import{P as l}from"./PluginHeader-D8Trzw9X.js";import{C as p}from"./Container-Crh7VIyY.js";import{T as t}from"./Text-DUfmcpTJ.js";import{B as j}from"./BUIProvider-B0bo4_7X.js";import"./preload-helper-PPVm8Dsz.js";import"./index-D7Tj90YG.js";import"./index-DFeG4DRW.js";import"./utils-CDT9tY2S.js";import"./useObjectRef-Dh2gEfa6.js";import"./useCollection-CUfPLg1u.js";import"./CollectionBuilder-Cb0-NFfG.js";import"./filterDOMProps-B_LRQ0gi.js";import"./openLink-CRSUmF9H.js";import"./Hidden-Dcs5W3HO.js";import"./keyboard-CtHdo0qK.js";import"./getMetaValue-B5v1OLn3.js";import"./FocusScope-CLc7t2hw.js";import"./useEvent-DA1vBrh4.js";import"./useFocusRing-pSbT8Kry.js";import"./I18nProvider-CRirKOMA.js";import"./usePress-CWnBa2pr.js";import"./textSelection-DvdllXPZ.js";import"./useControlledState-CaNP8dJw.js";import"./Link-bjXKAaK8.js";import"./useLink-DAoaY2nm.js";import"./useHover-7UHS_zKF.js";import"./useLocalizedStringFormatter-jc5sF4Zn.js";import"./Button-DlvouDm0.js";import"./Label-Bvv7VhQS.js";import"./useLabel-D_sXTCHO.js";import"./useLabels-B3ziwJR7.js";import"./number-BCCt_cUM.js";import"./useButton-DcEy7E7O.js";import"./Menu-DETrU7Jq.js";import"./Autocomplete-DZ0WCin3.js";import"./useLoadMoreSentinel-BRlFE070.js";import"./Input-96XzWB02.js";import"./ListBox-cZithZqf.js";import"./SelectionIndicator-Cij4pEZw.js";import"./Separator-CUJZv3av.js";import"./Text-DQ6obkK9.js";import"./useListState-BWIqSTdE.js";import"./Dialog-BoemKr4d.js";import"./Heading-Ce38451O.js";import"./useOverlayTriggerState-BO3IAucX.js";import"./VisuallyHidden-tJGXQgpo.js";import"./animation-Bv-wAIBN.js";import"./SearchField-Dz6ovTrw.js";import"./FieldError-B-jWK6Sw.js";import"./Form-CuQGOrPT.js";import"./useFormValidation-Cur0ZOXd.js";import"./useTextField-h0Ke41sc.js";import"./useField-C9OU5ioH.js";import"./useFormReset-kVeTx1gV.js";import"./Virtualizer-BF0m8OKK.js";import"./useFilter-BoLDotRT.js";import"./getNodeText-BYTApI6f.js";import"./BUIRoutingProvider-BWpLWq41.js";import"./Link-nLv6FY_B.js";import"./Tooltip-CxmR2GKI.js";import"./useTooltipTriggerState-DESMJc6F.js";import"./VisuallyHidden-B8ACjkE3.js";import"./Tabs-TuNJ1Hro.js";import"./useHasTabbableChild-DeSvrrfh.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
